<?php

declare(strict_types=1);

namespace App\Http\Controllers\Prescripteur;

use App\Http\Controllers\Controller;
use App\Http\Requests\Prescripteur\CreateConsultationRequest;
use App\Http\Resources\ConsultationResource;
use App\Models\Consultation;
use App\Services\AntecedentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ConsultationController extends Controller
{
    public function __construct(
        private readonly AntecedentService $antecedentService,
    ) {}

    public function index(): JsonResponse
    {
        $consultations = Consultation::where('idPrescripteur', auth()->user()->prescripteur->idPrescripteur)
            ->with('dossierPatient.patient.user:idUser,nom,prenom', 'prescripteur.gerant.user:idUser,nom,prenom')
            ->paginate(15);

        return response()->json([
            'data' => ConsultationResource::collection($consultations),
            'meta' => [
                'current_page' => $consultations->currentPage(),
                'last_page' => $consultations->lastPage(),
                'per_page' => $consultations->perPage(),
                'total' => $consultations->total(),
            ],
            'links' => [
                'first' => $consultations->url(1),
                'last' => $consultations->url($consultations->lastPage()),
                'prev' => $consultations->previousPageUrl(),
                'next' => $consultations->nextPageUrl(),
            ],
        ]);
    }

    public function store(CreateConsultationRequest $request): JsonResponse
    {
        $consultation = Consultation::create([
            ...$request->validated(),
            'idPrescripteur' => auth()->user()->prescripteur->idPrescripteur,
            'dateConsultation' => now(),
        ]);

        $this->creerAntecedentDepuisConsultation($consultation, $request->validated());

        return response()->json([
            'data' => new ConsultationResource($consultation->load([
                'dossierPatient.patient.user:idUser,nom,prenom',
                'prescripteur.gerant.user:idUser,nom,prenom',
            ])),
            'message' => 'Consultation créée avec succès.',
        ], 201);
    }

    public function show(int $id): JsonResponse
    {
        $consultation = Consultation::with([
            'prescripteur.gerant.user:idUser,nom,prenom',
            'dossierPatient.patient.user:idUser,nom,prenom',
            'references',
        ])->findOrFail($id);

        return response()->json([
            'data' => new ConsultationResource($consultation),
        ]);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $consultation = Consultation::findOrFail($id);
        $consultation->update($request->only([
            'symptome', 'anamnese', 'examenClinique', 'diagnostic',
            'poids', 'taille', 'tensionArterielle', 'temperature',
            'frequenceCardiaque', 'saturationO2', 'ordonnance',
        ]));

        return response()->json([
            'data' => new ConsultationResource($consultation->load('dossierPatient.patient.user:idUser,nom,prenom')),
            'message' => 'Consultation mise à jour.',
        ]);
    }

    public function destroy(int $id): JsonResponse
    {
        Consultation::findOrFail($id)->delete();

        return response()->json(['message' => 'Consultation supprimée.']);
    }

    /**
     * Crée automatiquement un antécédent médical à partir du diagnostic
     * d'une consultation, en évitant les doublons.
     */
    private function creerAntecedentDepuisConsultation(Consultation $consultation, array $data): void
    {
        $diagnostic = trim($data['diagnostic'] ?? '');

        if ($diagnostic === '') {
            return;
        }

        $description = $diagnostic;
        if (! empty($data['symptome'])) {
            $description .= ' — Symptômes : '.trim($data['symptome']);
        }

        $this->antecedentService->creerSiAbsent(
            idDossier: $consultation->idDossier,
            typeAntecedent: 'medical',
            description: $description,
            idPrescripteur: $consultation->idPrescripteur,
        );
    }
}
