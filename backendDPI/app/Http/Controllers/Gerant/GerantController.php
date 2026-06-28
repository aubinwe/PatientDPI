<?php

declare(strict_types=1);

namespace App\Http\Controllers\Gerant;

use App\Http\Controllers\Controller;
use App\Http\Resources\PatientResource;
use App\Models\ActeMedical;
use App\Models\DossierPatient;
use App\Models\Hospitalisation;
use App\Models\Patient;
use App\Models\Prescripteur;
use App\Models\Reference;
use App\Models\Service;
use App\Models\StructureSanitaire;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class GerantController extends Controller
{
    public function statistiques(): JsonResponse
    {
        if (auth()->user()->gerant === null) {
            return response()->json(['message' => 'Profil gérant introuvable.'], 404);
        }

        $user = auth()->user();
        $prescripteur = $user->prescripteur;
        $idService = $user->gerant?->idService;

        if ($prescripteur !== null) {
            $idPrescripteur = $prescripteur->idPrescripteur;
            $patientsAffectes = Patient::whereHas('dossierPatient.actesMedical', fn ($q) => $q
                ->whereIn('type_acte', ['affectation', 'hospitalisation', 'consultation'])
                ->where('idPrescripteur', $idPrescripteur)
            )->count();
        } else {
            $patientsAffectes = $idService !== null
                ? Patient::whereHas('dossierPatient.actesMedical', fn ($q) => $q
                    ->whereIn('type_acte', ['affectation', 'hospitalisation', 'consultation'])
                    ->whereHas('prescripteur.gerant', fn ($g) => $g->where('idService', $idService))
                )->count()
                : 0;
        }

        return response()->json([
            'data' => [
                'patientsEnAttente' => Patient::whereDoesntHave('dossierPatient')->count(),
                'admissionsDuJour' => Hospitalisation::whereDate('created_at', today())->count(),
                'referencesRecues' => Reference::where('statut', 'en_attente')->count(),
                'patientsAffectes' => $patientsAffectes,
                'dossiersCrees' => DossierPatient::count(),
                'referencesTraitees' => Reference::whereIn('statut', ['acceptee', 'traitee'])->count(),
            ],
        ]);
    }

    public function patientsAffectes(): JsonResponse
    {
        $user = auth()->user();
        $prescripteur = $user->prescripteur;

        if ($prescripteur !== null) {
            $idPrescripteur = $prescripteur->idPrescripteur;

            $patients = Patient::whereHas('dossierPatient.actesMedical', function ($query) use ($idPrescripteur): void {
                $query->whereIn('type_acte', ['affectation', 'hospitalisation', 'consultation'])
                    ->where('idPrescripteur', $idPrescripteur);
            })->with([
                'user:idUser,nom,prenom,sexe,telephone,email',
                'dossierPatient.actesMedical.prescripteur.gerant.service:idService,nomService',
                'dossierPatient.actesMedical.prescripteur.gerant.user:idUser,nom,prenom',
            ])->paginate(15);
        } else {
            $idService = $user->gerant?->idService;

            if ($idService === null) {
                return response()->json(['data' => [], 'meta' => ['current_page' => 1, 'last_page' => 1, 'per_page' => 15, 'total' => 0], 'links' => []]);
            }

            $patients = Patient::whereHas('dossierPatient.actesMedical', function ($query) use ($idService): void {
                $query->whereIn('type_acte', ['affectation', 'hospitalisation', 'consultation'])
                    ->whereHas('prescripteur.gerant', function ($q) use ($idService): void {
                        $q->where('idService', $idService);
                    });
            })->with([
                'user:idUser,nom,prenom,sexe,telephone,email',
                'dossierPatient.actesMedical.prescripteur.gerant.service:idService,nomService',
                'dossierPatient.actesMedical.prescripteur.gerant.user:idUser,nom,prenom',
            ])->paginate(15);
        }

        return response()->json([
            'data' => PatientResource::collection($patients),
            'meta' => [
                'current_page' => $patients->currentPage(),
                'last_page' => $patients->lastPage(),
                'per_page' => $patients->perPage(),
                'total' => $patients->total(),
            ],
            'links' => [
                'first' => $patients->url(1),
                'last' => $patients->url($patients->lastPage()),
                'prev' => $patients->previousPageUrl(),
                'next' => $patients->nextPageUrl(),
            ],
        ]);
    }

    public function affecterPatient(Request $request): JsonResponse
    {
        $request->validate([
            'idPatient' => ['required', 'exists:patients,idPatient'],
            'motif' => ['required', 'string'],
            'idService' => ['required', 'exists:services,idService'],
            'idPrescripteur' => ['required', 'exists:prescripteurs,idPrescripteur'],
            'dateAffectation' => ['nullable', 'date'],
            'statut' => ['nullable', 'in:en_cours,termine'],
        ]);

        $gerant = auth()->user()->gerant;

        if ($gerant === null) {
            return response()->json(['message' => 'Profil gérant introuvable.'], 404);
        }

        $patient = Patient::findOrFail($request->idPatient);
        $dossier = DossierPatient::where('idPatient', $patient->idPatient)->first();

        if ($dossier === null) {
            return response()->json(['message' => 'Ce patient n\'a pas encore de dossier.'], 400);
        }

        $alreadyAffected = ActeMedical::where('idDossier', $dossier->idDossier)
            ->where('type_acte', 'affectation')
            ->where('idPrescripteur', $request->idPrescripteur)
            ->exists();

        if ($alreadyAffected) {
            return response()->json(['message' => 'Ce patient est déjà affecté à ce prescripteur.'], 409);
        }

        ActeMedical::create([
            'idDossier' => $dossier->idDossier,
            'idPrescripteur' => $request->idPrescripteur,
            'dateDebut' => $request->dateAffectation ? Carbon::parse($request->dateAffectation) : now(),
            'motif' => $request->motif,
            'type_acte' => 'affectation',
            'statut' => $request->statut ?? 'en_cours',
        ]);

        return response()->json([
            'message' => 'Patient affecté avec succès.',
            'data' => new PatientResource($patient->load('user:idUser,nom,prenom')),
        ]);
    }

    public function searchPatients(Request $request): JsonResponse
    {
        $request->validate(['q' => ['required', 'string', 'min:2']]);

        $q = $request->q;

        $patients = Patient::whereHas('user', function ($query) use ($q): void {
            $query->where(function ($sub) use ($q): void {
                $sub->where('nom', 'like', "%{$q}%")
                    ->orWhere('prenom', 'like', "%{$q}%")
                    ->orWhere('telephone', 'like', "%{$q}%")
                    ->orWhere('email', 'like', "%{$q}%");
            });
        })
            ->with([
                'user:idUser,nom,prenom,sexe,telephone,email',
                'dossierPatient:idDossier,idPatient',
            ])
            ->limit(10)
            ->get();

        return response()->json([
            'data' => $patients->map(fn (Patient $p) => [
                'idPatient' => $p->idPatient,
                'idUser' => $p->idUser,
                'nom' => $p->user?->nom,
                'prenom' => $p->user?->prenom,
                'sexe' => $p->user?->sexe,
                'telephone' => $p->user?->telephone,
                'email' => $p->user?->email,
                'dateNaissance' => $p->dateNaissance?->format('Y-m-d'),
                'lieuNaissance' => $p->lieuNaissance,
                'groupeSanguin' => $p->groupeSanguin,
                'nomMere' => $p->nomMere,
                'prenomMere' => $p->prenomMere,
                'nomPere' => $p->nomPere,
                'prenomPere' => $p->prenomPere,
                'nomPersonnePrevenir' => $p->nomPersonnePrevenir,
                'prenomPersonnePrevenir' => $p->prenomPersonnePrevenir,
                'contactPrevenir' => $p->contactPrevenir,
                'hasDossier' => $p->dossierPatient !== null,
            ]),
        ]);
    }

    public function listServices(): JsonResponse
    {
        $services = Service::query()
            ->with('structureSanitaire')
            ->orderBy('nomService')
            ->get(['idService', 'nomService', 'idSanitaire']);

        return response()->json([
            'data' => $services->map(fn (Service $s) => [
                'idService' => $s->idService,
                'nomService' => $s->nomService,
                'idSanitaire' => $s->idSanitaire,
                'structureSanitaire' => $s->structureSanitaire?->nomSanitaire,
            ]),
        ]);
    }

    public function listPrescripteurs(int $idService): JsonResponse
    {
        $prescripteurs = Prescripteur::whereHas('gerant', fn ($q) => $q->where('idService', $idService))
            ->with('gerant.user:idUser,nom,prenom')
            ->get();

        return response()->json([
            'data' => $prescripteurs->map(fn (Prescripteur $p) => [
                'idPrescripteur' => $p->idPrescripteur,
                'specialite' => $p->specialite,
                'nom' => $p->gerant?->user?->nom,
                'prenom' => $p->gerant?->user?->prenom,
                'disponibilite' => $p->disponibilite ?? 'disponible',
            ]),
        ]);
    }

    public function monServicePrescripteurs(): JsonResponse
    {
        $idService = auth()->user()->gerant->idService;

        $prescripteurs = Prescripteur::whereHas('gerant', fn ($q) => $q->where('idService', $idService))
            ->with('gerant.user:idUser,nom,prenom,email,telephone')
            ->get();

        $data = $prescripteurs->map(fn (Prescripteur $p) => [
            'idPrescripteur' => $p->idPrescripteur,
            'specialite' => $p->specialite,
            'disponibilite' => $p->disponibilite ?? 'disponible',
            'nom' => $p->gerant?->user?->nom,
            'prenom' => $p->gerant?->user?->prenom,
            'email' => $p->gerant?->user?->email,
            'telephone' => $p->gerant?->user?->telephone,
        ]);

        return response()->json(['data' => $data]);
    }

    public function listStructures(): JsonResponse
    {
        $structures = StructureSanitaire::query()
            ->orderBy('nomSanitaire')
            ->get(['idSanitaire', 'nomSanitaire']);

        return response()->json([
            'data' => $structures->map(fn (StructureSanitaire $s) => [
                'idSanitaire' => $s->idSanitaire,
                'nomSanitaire' => $s->nomSanitaire,
            ]),
        ]);
    }

    public function searchPatientsSansDossier(Request $request): JsonResponse
    {
        $request->validate(['q' => ['required', 'string', 'min:2']]);

        $q = $request->q;

        $patients = Patient::whereDoesntHave('dossierPatient')
            ->whereHas('user', function ($query) use ($q): void {
                $query->where(function ($sub) use ($q): void {
                    $sub->where('nom', 'like', "%{$q}%")
                        ->orWhere('prenom', 'like', "%{$q}%")
                        ->orWhere('telephone', 'like', "%{$q}%")
                        ->orWhere('email', 'like', "%{$q}%");
                });
            })
            ->with('user:idUser,nom,prenom,sexe,telephone,email')
            ->limit(10)
            ->get();

        return response()->json([
            'data' => $patients->map(fn (Patient $p) => [
                'idPatient' => $p->idPatient,
                'idUser' => $p->idUser,
                'nom' => $p->user?->nom,
                'prenom' => $p->user?->prenom,
                'sexe' => $p->user?->sexe,
                'telephone' => $p->user?->telephone,
                'email' => $p->user?->email,
                'dateNaissance' => $p->dateNaissance?->format('Y-m-d'),
                'lieuNaissance' => $p->lieuNaissance,
                'groupeSanguin' => $p->groupeSanguin,
                'nomMere' => $p->nomMere,
                'prenomMere' => $p->prenomMere,
                'nomPere' => $p->nomPere,
                'prenomPere' => $p->prenomPere,
                'nomPersonnePrevenir' => $p->nomPersonnePrevenir,
                'prenomPersonnePrevenir' => $p->prenomPersonnePrevenir,
                'contactPrevenir' => $p->contactPrevenir,
            ]),
        ]);
    }
}
