<?php

declare(strict_types=1);

namespace App\Http\Controllers\Prescripteur;

use App\Http\Controllers\Controller;
use App\Http\Resources\MiseEnObservationResource;
use App\Models\ActeMedical;
use App\Models\Hospitalisation;
use App\Models\MiseEnObservation;
use App\Services\AntecedentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MiseEnObservationController extends Controller
{
    public function __construct(
        private readonly AntecedentService $antecedentService,
    ) {}

    public function index(): JsonResponse
    {
        $observations = MiseEnObservation::whereHas('acteMedical', function ($q): void {
            $q->where('idPrescripteur', auth()->user()->prescripteur->idPrescripteur);
        })->with([
            'acteMedical.dossierPatient.patient.user:idUser,nom,prenom',
        ])->paginate(15);

        return response()->json([
            'data' => MiseEnObservationResource::collection($observations),
            'meta' => [
                'current_page' => $observations->currentPage(),
                'last_page' => $observations->lastPage(),
                'per_page' => $observations->perPage(),
                'total' => $observations->total(),
            ],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'idDossier' => ['required', 'exists:dossier_patients,idDossier'],
            'motif' => ['required', 'string', 'min:10'],
            'dureeObservation' => ['required', 'integer', 'min:1', 'max:72'],
            'signesVitaux' => ['nullable', 'json'],
        ]);

        $acte = ActeMedical::create([
            'idDossier' => $validated['idDossier'],
            'idPrescripteur' => auth()->user()->prescripteur->idPrescripteur,
            'motif' => $validated['motif'],
            'type_acte' => 'observation',
            'dateDebut' => now(),
            'statut' => 'en_cours',
        ]);

        $observation = MiseEnObservation::create([
            'idActe' => $acte->idActe,
            'statutObservation' => 'en_cours',
            'dureeObservation' => $validated['dureeObservation'],
            'signesVitaux' => $validated['signesVitaux'] ?? null,
        ]);

        $this->antecedentService->creerSiAbsent(
            idDossier: $validated['idDossier'],
            typeAntecedent: 'medical',
            description: 'Observation : '.$validated['motif'],
            idPrescripteur: auth()->user()->prescripteur->idPrescripteur,
        );

        return response()->json([
            'data' => new MiseEnObservationResource($observation->load('acteMedical.dossierPatient.patient.user:idUser,nom,prenom')),
            'message' => 'Mise en observation créée.',
        ], 201);
    }

    public function show(int $id): JsonResponse
    {
        $observation = MiseEnObservation::with([
            'acteMedical.dossierPatient.patient.user:idUser,nom,prenom',
        ])->findOrFail($id);

        return response()->json([
            'data' => new MiseEnObservationResource($observation),
        ]);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $observation = MiseEnObservation::findOrFail($id);

        $validated = $request->validate([
            'dureeObservation' => ['sometimes', 'integer', 'min:1', 'max:72'],
            'signesVitaux' => ['nullable', 'json'],
            'evolution' => ['nullable', 'string'],
            'statutObservation' => ['sometimes', 'string', 'in:en_cours,terminee,hospitalisee'],
        ]);

        $observation->update($validated);

        return response()->json([
            'data' => new MiseEnObservationResource($observation->load('acteMedical.dossierPatient.patient.user:idUser,nom,prenom')),
            'message' => 'Observation mise à jour.',
        ]);
    }

    public function cloturer(int $id): JsonResponse
    {
        $observation = MiseEnObservation::findOrFail($id);

        $observation->update(['statutObservation' => 'terminee']);
        $observation->acteMedical->update(['dateFin' => now(), 'statut' => 'termine']);

        return response()->json([
            'data' => new MiseEnObservationResource($observation->load('acteMedical.dossierPatient.patient.user:idUser,nom,prenom')),
            'message' => 'Observation clôturée.',
        ]);
    }

    public function hospitaliser(Request $request, int $id): JsonResponse
    {
        $observation = MiseEnObservation::findOrFail($id);

        $observation->update(['statutObservation' => 'hospitalisee']);

        $acteMedical = ActeMedical::create([
            'idDossier' => $observation->acteMedical->idDossier,
            'idPrescripteur' => $observation->acteMedical->idPrescripteur,
            'motif' => 'Conversion observation vers hospitalisation: '.$observation->acteMedical->motif,
            'type_acte' => 'hospitalisation',
            'dateDebut' => now(),
        ]);

        Hospitalisation::create([
            'idActe' => $acteMedical->idActe,
            'statutHospi' => 'en_cours',
            'modeEntree' => 'urgence',
        ]);

        return response()->json([
            'message' => 'Patient hospitalisé depuis l\'observation.',
            'data' => [
                'observation' => new MiseEnObservationResource($observation->load('acteMedical.dossierPatient.patient.user:idUser,nom,prenom')),
            ],
        ]);
    }

    public function destroy(int $id): JsonResponse
    {
        $observation = MiseEnObservation::findOrFail($id);
        $observation->delete();

        return response()->json(['message' => 'Observation supprimée.']);
    }
}
