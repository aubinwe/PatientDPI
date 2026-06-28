<?php

declare(strict_types=1);

namespace App\Http\Controllers\Prescripteur;

use App\Http\Controllers\Controller;
use App\Http\Requests\Prescripteur\ContreReferenceRequest;
use App\Http\Requests\Prescripteur\CreateReferenceRequest;
use App\Http\Resources\ReferenceResource;
use App\Models\Gerant;
use App\Models\Notification;
use App\Models\Reference;
use App\Services\ReferenceService;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

class ReferenceController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $idPrescripteur = auth()->user()->prescripteur->idPrescripteur;

        $query = Reference::where(function ($q) use ($idPrescripteur) {
            $q->where('idPrescripteur', $idPrescripteur)
                ->orWhere('idPrescripteurDestination', $idPrescripteur);
        })
            ->with([
                'dossierPatient.patient.user:idUser,nom,prenom',
                'consultation',
                'prescripteur.gerant.user:idUser,nom,prenom',
                'serviceDestination',
                'prescripteurDestination.gerant.user:idUser,nom,prenom',
            ]);

        if ($request->filled('type')) {
            $query->where('type', $request->type);
        }

        if ($request->filled('statut')) {
            $query->where('statut', $request->statut);
        }

        $references = $query->orderBy('created_at', 'desc')->paginate(15);

        return response()->json([
            'data' => ReferenceResource::collection($references),
            'current_page' => $references->currentPage(),
            'last_page' => $references->lastPage(),
            'per_page' => $references->perPage(),
            'total' => $references->total(),
        ]);
    }

    public function store(CreateReferenceRequest $request, ReferenceService $referenceService): JsonResponse
    {
        $data = $request->validated();
        $data['idPrescripteur'] = auth()->user()->prescripteur->idPrescripteur;

        $reference = $referenceService->creerReference($data);

        $this->notifierGerantDestination($reference);

        return response()->json([
            'data' => new ReferenceResource($reference->load([
                'dossierPatient.patient.user:idUser,nom,prenom',
                'consultation',
            ])),
        ], 201);
    }

    public function show(int $id): JsonResponse
    {
        $reference = Reference::with([
            'dossierPatient.patient.user:idUser,nom,prenom',
            'consultation',
        ])->findOrFail($id);

        return response()->json([
            'data' => new ReferenceResource($reference),
        ]);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $reference = Reference::findOrFail($id);
        $reference->update($request->only(['type', 'niveauUrgence', 'descriptionRef', 'structureDestination', 'statut']));

        return response()->json([
            'data' => new ReferenceResource($reference->load([
                'dossierPatient.patient.user:idUser,nom,prenom',
                'consultation',
            ])),
        ]);
    }

    public function destroy(int $id): JsonResponse
    {
        Reference::findOrFail($id)->delete();

        return response()->json(null, 204);
    }

    public function contreReference(ContreReferenceRequest $request, ReferenceService $referenceService): JsonResponse
    {
        $reference = $referenceService->creerContreReference($request->validated());

        $this->notifierGerantDestination($reference);

        return response()->json([
            'data' => new ReferenceResource($reference->load([
                'dossierPatient.patient.user:idUser,nom,prenom',
                'consultation',
            ])),
        ], 201);
    }

    public function genererFiche(int $id): Response
    {
        $reference = Reference::with([
            'dossierPatient.patient.user:idUser,nom,prenom,telephone',
            'prescripteur.gerant.user:idUser,nom,prenom',
            'prescripteur.gerant.service.structureSanitaire',
        ])->findOrFail($id);

        $data = [
            'reference' => $reference,
            'dossier' => $reference->dossierPatient,
            'patient' => $reference->dossierPatient?->patient,
            'user' => $reference->dossierPatient?->patient?->user,
            'prescripteur' => $reference->prescripteur?->gerant?->user,
            'structure' => $reference->prescripteur?->gerant?->service?->structureSanitaire,
            'service' => $reference->prescripteur?->gerant?->service,
        ];

        $pdf = Pdf::loadView('pdf.reference', $data)
            ->setPaper('a4')
            ->setOption('isRemoteEnabled', true);

        return $pdf->download("reference-{$reference->numeroReference}.pdf");
    }

    public function envoyer(int $id): JsonResponse
    {
        $reference = Reference::where('idPrescripteur', auth()->user()->prescripteur->idPrescripteur)
            ->findOrFail($id);

        if ($reference->statut !== 'en_attente') {
            return response()->json(['message' => 'Cette référence a déjà été envoyée ou traitée.'], 400);
        }

        $this->notifierGerantDestination($reference);

        return response()->json([
            'data' => $reference,
            'message' => 'Référence envoyée à la structure de destination.',
        ]);
    }

    private function notifierGerantDestination(Reference $reference): void
    {
        $prescripteurNom = $reference->prescripteur?->gerant?->user
            ? $reference->prescripteur->gerant->user->prenom.' '.$reference->prescripteur->gerant->user->nom
            : 'Un prescripteur';
        $structureDepart = $reference->structureDepart ?? 'Inconnue';
        $structureDest = $reference->structureDestination ?? 'Inconnue';

        if ($reference->type === 'contre_reference') {
            $gerant = Gerant::whereHas('service.structureSanitaire', function ($q) use ($structureDest) {
                $q->where('nomSanitaire', $structureDest);
            })->with('user:idUser,nom,prenom')->first();
        } else {
            $gerant = $reference->prescripteur?->gerant;
        }

        $user = $gerant?->user;
        if ($user === null) {
            return;
        }

        $label = $reference->type === 'contre_reference' ? 'Contre-référence' : 'Référence';

        Notification::create([
            'idUser' => $user->idUser,
            'type' => 'reference_recue',
            'titre' => "Nouvelle {$label} reçue",
            'message' => "{$label} {$reference->numeroReference} ({$reference->niveauUrgence}) provenant de {$structureDepart}, créée par {$prescripteurNom}.",
            'lu' => false,
            'data' => [
                'idReference' => $reference->idReference,
                'numeroReference' => $reference->numeroReference,
                'type' => $reference->type,
                'niveauUrgence' => $reference->niveauUrgence,
                'structureDepart' => $structureDepart,
                'prescripteurNom' => $prescripteurNom,
            ],
        ]);
    }
}
