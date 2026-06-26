<?php

declare(strict_types=1);

namespace App\Http\Controllers\Patient;

use App\Http\Controllers\Controller;
use App\Http\Resources\DossierPatientResource;
use App\Models\DossierPatient;
use App\Models\Patient;
use App\Models\User;
use App\Services\DossierService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class DossierPatientController extends Controller
{
    public function __construct(
        private readonly DossierService $dossierService,
    ) {}

    public function monDossier(): JsonResponse
    {
        $patient = auth()->user()->patient;

        if ($patient === null) {
            return response()->json(['message' => 'Profil patient introuvable.'], 404);
        }

        $dossier = DossierPatient::with([
            'patient.user:idUser,nom,prenom,sexe,telephone,email,dateNaissance',
            'antecedents',
            'consultations',
            'actesMedical',
            'references',
        ])->where('idPatient', $patient->idPatient)->first();

        if ($dossier === null) {
            return response()->json(['message' => 'Aucun dossier médical trouvé.'], 404);
        }

        return response()->json([
            'data' => new DossierPatientResource($dossier),
        ]);
    }

    public function index(Request $request): JsonResponse
    {
        $query = DossierPatient::with([
            'patient.user:idUser,nom,prenom,sexe,telephone',
        ]);

        if ($request->search) {
            $query->where(function ($q) use ($request): void {
                $q->where('numeroDossier', 'like', "%{$request->search}%")
                    ->orWhereHas('patient.user', function ($u) use ($request): void {
                        $u->where('nom', 'like', "%{$request->search}%")
                            ->orWhere('prenom', 'like', "%{$request->search}%");
                    });
            });
        }

        if ($request->statut) {
            $query->where('statut', $request->statut);
        }

        $dossiers = $query->orderBy('created_at', 'desc')->paginate(15);

        return response()->json([
            'data' => DossierPatientResource::collection($dossiers),
            'meta' => [
                'current_page' => $dossiers->currentPage(),
                'last_page' => $dossiers->lastPage(),
                'per_page' => $dossiers->perPage(),
                'total' => $dossiers->total(),
            ],
        ]);
    }

    public function search(Request $request): JsonResponse
    {
        $request->validate(['q' => ['required', 'string', 'min:2']]);

        $q = $request->q;

        $dossiers = DossierPatient::where(function ($query) use ($q): void {
            $query->where('numeroDossier', 'like', "%{$q}%")
                ->orWhereHas('patient.user', function ($u) use ($q): void {
                    $u->where('nom', 'like', "%{$q}%")
                        ->orWhere('prenom', 'like', "%{$q}%")
                        ->orWhere('telephone', 'like', "%{$q}%");
                });
        })->with(['patient.user:idUser,nom,prenom,sexe,telephone'])->limit(10)->get();

        return response()->json([
            'data' => DossierPatientResource::collection($dossiers),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'nom' => ['required', 'string', 'max:100'],
            'prenom' => ['required', 'string', 'max:100'],
            'sexe' => ['required', 'in:M,F'],
            'telephone' => ['required', 'string', 'max:20'],
            'email' => ['required', 'email', 'unique:users,email'],
            'dateNaissance' => ['required', 'date'],
            'lieuNaissance' => ['required', 'string', 'max:100'],
            'groupeSanguin' => ['nullable', 'string', 'max:5'],
            'nomMere' => ['nullable', 'string', 'max:100'],
            'prenomMere' => ['nullable', 'string', 'max:100'],
            'nomPere' => ['nullable', 'string', 'max:100'],
            'prenomPere' => ['nullable', 'string', 'max:100'],
            'nomPersonnePrevenir' => ['nullable', 'string', 'max:100'],
            'prenomPersonnePrevenir' => ['nullable', 'string', 'max:100'],
            'contactPrevenir' => ['nullable', 'string', 'max:20'],
        ]);

        $dossier = DB::transaction(function () use ($validated): DossierPatient {
            $user = User::create([
                'nom' => $validated['nom'],
                'prenom' => $validated['prenom'],
                'sexe' => $validated['sexe'],
                'telephone' => $validated['telephone'],
                'email' => $validated['email'],
                'password' => Hash::make('Patient@2025'),
                'role' => 'patient',
                'statut' => 'actif',
            ]);

            $patient = Patient::create([
                'idUser' => $user->idUser,
                'dateNaissance' => $validated['dateNaissance'],
                'lieuNaissance' => $validated['lieuNaissance'],
                'groupeSanguin' => $validated['groupeSanguin'] ?? null,
                'nomMere' => $validated['nomMere'] ?? null,
                'prenomMere' => $validated['prenomMere'] ?? null,
                'nomPere' => $validated['nomPere'] ?? null,
                'prenomPere' => $validated['prenomPere'] ?? null,
                'nomPersonnePrevenir' => $validated['nomPersonnePrevenir'] ?? null,
                'prenomPersonnePrevenir' => $validated['prenomPersonnePrevenir'] ?? null,
                'contactPrevenir' => $validated['contactPrevenir'] ?? null,
            ]);

            return $this->dossierService->creerDossier($patient->idPatient);
        });

        return response()->json([
            'data' => new DossierPatientResource($dossier->load('patient.user:idUser,nom,prenom,sexe,telephone,email')),
            'message' => 'Patient et dossier créés.',
        ], 201);
    }

    public function storeForPatient(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'idPatient' => ['required', 'exists:patients,idPatient'],
            'groupeSanguin' => ['nullable', 'string', 'max:5'],
            'nomMere' => ['nullable', 'string', 'max:100'],
            'prenomMere' => ['nullable', 'string', 'max:100'],
            'nomPere' => ['nullable', 'string', 'max:100'],
            'prenomPere' => ['nullable', 'string', 'max:100'],
            'nomPersonnePrevenir' => ['nullable', 'string', 'max:100'],
            'prenomPersonnePrevenir' => ['nullable', 'string', 'max:100'],
            'contactPrevenir' => ['nullable', 'string', 'max:20'],
        ]);

        $patient = Patient::findOrFail($validated['idPatient']);

        $existingDossier = DossierPatient::where('idPatient', $patient->idPatient)->first();
        if ($existingDossier !== null) {
            return response()->json(['message' => 'Ce patient possède déjà un dossier.'], 409);
        }

        $patient->update([
            'groupeSanguin' => $validated['groupeSanguin'] ?? $patient->groupeSanguin,
            'nomMere' => $validated['nomMere'] ?? $patient->nomMere,
            'prenomMere' => $validated['prenomMere'] ?? $patient->prenomMere,
            'nomPere' => $validated['nomPere'] ?? $patient->nomPere,
            'prenomPere' => $validated['prenomPere'] ?? $patient->prenomPere,
            'nomPersonnePrevenir' => $validated['nomPersonnePrevenir'] ?? $patient->nomPersonnePrevenir,
            'prenomPersonnePrevenir' => $validated['prenomPersonnePrevenir'] ?? $patient->prenomPersonnePrevenir,
            'contactPrevenir' => $validated['contactPrevenir'] ?? $patient->contactPrevenir,
        ]);

        $dossier = $this->dossierService->creerDossier($patient->idPatient);

        return response()->json([
            'data' => new DossierPatientResource($dossier->load('patient.user:idUser,nom,prenom,sexe,telephone,email')),
            'message' => 'Dossier créé pour le patient existant.',
        ], 201);
    }

    public function show(int $id): JsonResponse
    {
        $dossier = DossierPatient::with([
            'patient.user:idUser,nom,prenom,sexe,telephone,email',
            'antecedents',
            'consultations.prescripteur.gerant.user:idUser,nom,prenom',
            'actesMedical.hospitalisation',
            'actesMedical.miseEnObservation',
            'references.prescripteur.gerant.user:idUser,nom,prenom',
        ])->findOrFail($id);

        return response()->json([
            'data' => new DossierPatientResource($dossier),
        ]);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $dossier = DossierPatient::findOrFail($id);

        $validated = $request->validate([
            'statut' => ['sometimes', 'in:actif,archive'],
        ]);

        $dossier->update($validated);

        return response()->json([
            'data' => new DossierPatientResource($dossier->load('patient.user:idUser,nom,prenom')),
            'message' => 'Dossier mis à jour.',
        ]);
    }

    public function destroy(int $id): JsonResponse
    {
        $dossier = DossierPatient::findOrFail($id);
        $dossier->delete();

        return response()->json(['message' => 'Dossier supprimé.']);
    }
}
