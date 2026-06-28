<?php

declare(strict_types=1);

namespace App\Http\Controllers\Prescripteur;

use App\Http\Controllers\Controller;
use App\Http\Resources\HospitalisationResource;
use App\Models\ActeMedical;
use App\Models\Hospitalisation;
use App\Services\AntecedentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class HospitalisationController extends Controller
{
    public function __construct(
        private readonly AntecedentService $antecedentService,
    ) {}

    public function index(): JsonResponse
    {
        $hospitalisations = Hospitalisation::whereHas('acteMedical', function ($q): void {
            $q->where('idPrescripteur', auth()->user()->prescripteur->idPrescripteur);
        })->with([
            'acteMedical.dossierPatient.patient.user:idUser,nom,prenom',
        ])->paginate(15);

        return response()->json([
            'data' => HospitalisationResource::collection($hospitalisations),
            'meta' => [
                'current_page' => $hospitalisations->currentPage(),
                'last_page' => $hospitalisations->lastPage(),
                'per_page' => $hospitalisations->perPage(),
                'total' => $hospitalisations->total(),
            ],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'idDossier' => ['required', 'exists:dossier_patients,idDossier'],
            'motif' => ['required', 'string', 'min:10'],
            'chambre' => ['nullable', 'string', 'max:20'],
            'lit' => ['nullable', 'string', 'max:20'],
            'dateEntreePrevue' => ['nullable', 'date'],
            'dateSortiePrevue' => ['nullable', 'date', 'after_or_equal:dateEntreePrevue'],
            'modeEntree' => ['nullable', 'string', 'in:urgence,programmee,transfert'],
        ]);

        $acte = ActeMedical::create([
            'idDossier' => $validated['idDossier'],
            'idPrescripteur' => auth()->user()->prescripteur->idPrescripteur,
            'motif' => $validated['motif'],
            'type_acte' => 'hospitalisation',
            'dateDebut' => now(),
            'statut' => 'en_cours',
        ]);

        $hospitalisation = Hospitalisation::create([
            'idActe' => $acte->idActe,
            'chambre' => $validated['chambre'] ?? null,
            'lit' => $validated['lit'] ?? null,
            'dateEntreePrevue' => $validated['dateEntreePrevue'] ?? now(),
            'dateSortiePrevue' => $validated['dateSortiePrevue'] ?? null,
            'modeEntree' => $validated['modeEntree'] ?? 'programmee',
            'statutHospi' => 'en_cours',
        ]);

        $this->antecedentService->creerSiAbsent(
            idDossier: $validated['idDossier'],
            typeAntecedent: 'medical',
            description: 'Hospitalisation : '.$validated['motif'],
            idPrescripteur: auth()->user()->prescripteur->idPrescripteur,
        );

        return response()->json([
            'data' => new HospitalisationResource($hospitalisation->load('acteMedical.dossierPatient.patient.user:idUser,nom,prenom')),
            'message' => 'Hospitalisation créée.',
        ], 201);
    }

    public function show(int $id): JsonResponse
    {
        $hospitalisation = Hospitalisation::with([
            'acteMedical.dossierPatient.patient.user:idUser,nom,prenom',
            'acteMedical.dossierPatient.antecedents',
        ])->findOrFail($id);

        return response()->json([
            'data' => new HospitalisationResource($hospitalisation),
        ]);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $hospitalisation = Hospitalisation::findOrFail($id);

        $validated = $request->validate([
            'statutHospi' => ['sometimes', 'in:en_cours,terminee,transferee,decede'],
            'chambre' => ['nullable', 'string', 'max:20'],
            'lit' => ['nullable', 'string', 'max:20'],
            'dateEntreePrevue' => ['nullable', 'date'],
            'dateSortiePrevue' => ['nullable', 'date'],
            'modeEntree' => ['nullable', 'string', 'in:urgence,programmee,transfert'],
            'modeSortie' => ['nullable', 'string'],
        ]);

        $hospitalisation->update($validated);

        if (in_array($validated['statutHospi'] ?? '', ['terminee', 'transferee', 'decede'])) {
            $hospitalisation->acteMedical->update(['dateFin' => now(), 'statut' => 'termine']);
        }

        return response()->json([
            'data' => new HospitalisationResource($hospitalisation->load('acteMedical.dossierPatient.patient.user:idUser,nom,prenom')),
            'message' => 'Hospitalisation mise à jour.',
        ]);
    }

    public function sortie(Request $request, int $id): JsonResponse
    {
        $hospitalisation = Hospitalisation::findOrFail($id);

        $validated = $request->validate([
            'modeSortie' => ['required', 'string', 'in:guerison,transfert,deces,permission'],
            'dateSortieReelle' => ['required', 'date'],
        ]);

        $hospitalisation->update([
            'statutHospi' => $validated['modeSortie'] === 'transfert' ? 'transferee' : 'terminee',
            'modeSortie' => $validated['modeSortie'],
            'dateSortieReelle' => $validated['dateSortieReelle'],
        ]);

        $hospitalisation->acteMedical->update([
            'dateFin' => $validated['dateSortieReelle'],
            'statut' => 'termine',
        ]);

        return response()->json([
            'data' => new HospitalisationResource($hospitalisation->load('acteMedical.dossierPatient.patient.user:idUser,nom,prenom')),
            'message' => 'Sortie enregistrée.',
        ]);
    }

    public function destroy(int $id): JsonResponse
    {
        $hospitalisation = Hospitalisation::findOrFail($id);
        $hospitalisation->delete();

        return response()->json(['message' => 'Hospitalisation supprimée.']);
    }
}
