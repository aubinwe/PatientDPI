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

        $idService = auth()->user()->gerant->idService;

        return response()->json([
            'data' => [
                'patientsEnAttente' => Patient::whereDoesntHave('dossierPatient')->count(),
                'admissionsDuJour' => Hospitalisation::whereDate('created_at', today())->count(),
                'referencesRecues' => Reference::where('statut', 'en_attente')->count(),
                'patientsAffectes' => $idService !== null
                    ? Patient::whereHas('dossierPatient.actesMedical', fn ($q) => $q
                        ->whereIn('type_acte', ['affectation', 'hospitalisation', 'consultation'])
                        ->whereHas('prescripteur.gerant', fn ($g) => $g->where('idService', $idService))
                    )->count()
                    : 0,
                'dossiersCrees' => DossierPatient::count(),
                'referencesTraitees' => Reference::whereIn('statut', ['acceptee', 'traitee'])->count(),
            ],
        ]);
    }

    public function patientsAffectes(): JsonResponse
    {
        $idService = auth()->user()->gerant?->idService;

        if ($idService === null) {
            return response()->json(['data' => [], 'meta' => ['current_page' => 1, 'last_page' => 1, 'per_page' => 15, 'total' => 0], 'links' => []]);
        }

        $patients = Patient::whereHas('dossierPatient.actesMedical', function ($query) use ($idService): void {
            $query->whereIn('type_acte', ['affectation', 'hospitalisation', 'consultation'])
                ->whereHas('prescripteur.gerant', function ($q) use ($idService): void {
                    $q->where('idService', $idService);
                });
        })->with('user:idUser,nom,prenom,sexe,telephone,email')->paginate(15);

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
            'dateAffectation' => ['nullable', 'date'],
            'statut' => ['nullable', 'in:en_cours,termine'],
        ]);

        $gerant = auth()->user()->gerant;

        if ($gerant === null) {
            return response()->json(['message' => 'Profil gérant introuvable.'], 404);
        }

        $idService = $request->idService;

        $patient = Patient::findOrFail($request->idPatient);
        $dossier = DossierPatient::where('idPatient', $patient->idPatient)->first();

        if ($dossier === null) {
            return response()->json(['message' => 'Ce patient n\'a pas encore de dossier.'], 400);
        }

        $alreadyAffected = ActeMedical::where('idDossier', $dossier->idDossier)
            ->where('type_acte', 'affectation')
            ->whereHas('prescripteur.gerant', fn ($q) => $q->where('idService', $idService))
            ->exists();

        if ($alreadyAffected) {
            return response()->json(['message' => 'Ce patient est déjà affecté à ce service.'], 409);
        }

        $prescripteur = Prescripteur::whereHas('gerant', fn ($q) => $q->where('idService', $idService))->first();

        if ($prescripteur === null) {
            return response()->json(['message' => 'Aucun prescripteur trouvé dans ce service.'], 400);
        }

        ActeMedical::create([
            'idDossier' => $dossier->idDossier,
            'idPrescripteur' => $prescripteur->idPrescripteur,
            'dateDebut' => $request->dateAffectation ? Carbon::parse($request->dateAffectation) : now(),
            'motif' => $request->motif,
            'type_acte' => 'affectation',
            'statut' => $request->statut ?? 'en_cours',
        ]);

        return response()->json([
            'message' => 'Patient affecté au service avec succès.',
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
                'structureSanitaire' => $s->structureSanitaire?->nomSanitaire,
            ]),
        ]);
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
