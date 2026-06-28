<?php

declare(strict_types=1);

namespace App\Http\Controllers\Gerant;

use App\Http\Controllers\Controller;
use App\Http\Resources\ReferenceResource;
use App\Models\Notification;
use App\Models\Prescripteur;
use App\Models\Reference;
use App\Models\Service;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ReferenceController extends Controller
{
    public function index(): JsonResponse
    {
        $user = auth()->user();
        $gerant = $user->gerant;
        $structureName = $gerant?->service?->structureSanitaire?->nomSanitaire;

        $query = Reference::where('statut', 'en_attente')
            ->with([
                'prescripteur.gerant.user:idUser,nom,prenom',
                'dossierPatient.patient.user:idUser,nom,prenom',
                'consultation',
            ]);

        if ($structureName) {
            $query->where('structureDestination', $structureName);
        }

        $references = $query
            ->orderByRaw("FIELD(niveauUrgence, 'urgent', 'semi_urgent', 'non_urgent')")
            ->orderBy('created_at', 'desc')
            ->paginate(15);

        return response()->json([
            'data' => ReferenceResource::collection($references),
            'meta' => [
                'current_page' => $references->currentPage(),
                'last_page' => $references->lastPage(),
                'per_page' => $references->perPage(),
                'total' => $references->total(),
            ],
        ]);
    }

    public function accepter(Request $request, int $id): JsonResponse
    {
        $reference = Reference::findOrFail($id);

        if ($reference->statut !== 'en_attente') {
            return response()->json(['message' => 'Cette référence a déjà été traitée.'], 400);
        }

        $reference->update([
            'statut' => 'acceptee',
            'idGerantDecision' => auth()->user()->gerant->idGerant,
            'dateDecision' => now(),
        ]);

        $this->notifierPrescripteur($reference, 'acceptee');

        return response()->json([
            'data' => new ReferenceResource($reference->load([
                'prescripteur.gerant.user:idUser,nom,prenom',
                'dossierPatient.patient.user:idUser,nom,prenom',
            ])),
            'message' => 'Référence acceptée.',
        ]);
    }

    public function refuser(Request $request, int $id): JsonResponse
    {
        $reference = Reference::findOrFail($id);

        if ($reference->statut !== 'en_attente') {
            return response()->json(['message' => 'Cette référence a déjà été traitée.'], 400);
        }

        $validated = $request->validate([
            'motifRefus' => ['required', 'string', 'min:10'],
        ]);

        $reference->update([
            'statut' => 'refusee',
            'motifRefus' => $validated['motifRefus'],
            'idGerantDecision' => auth()->user()->gerant->idGerant,
            'dateDecision' => now(),
        ]);

        $this->notifierPrescripteur($reference, 'refusee');

        return response()->json([
            'data' => new ReferenceResource($reference->load([
                'prescripteur.gerant.user:idUser,nom,prenom',
                'dossierPatient.patient.user:idUser,nom,prenom',
            ])),
            'message' => 'Référence refusée.',
        ]);
    }

    public function transferer(Request $request, int $id): JsonResponse
    {
        $reference = Reference::findOrFail($id);

        if ($reference->statut !== 'en_attente') {
            return response()->json(['message' => 'Cette référence a déjà été traitée.'], 400);
        }

        $validated = $request->validate([
            'idServiceDestination' => ['required', 'exists:services,idService'],
            'idPrescripteurDestination' => ['required', 'exists:prescripteurs,idPrescripteur'],
        ]);

        $service = Service::find($validated['idServiceDestination']);
        $prescripteur = Prescripteur::with('gerant.user')->find($validated['idPrescripteurDestination']);

        $reference->update([
            'statut' => 'acceptee',
            'idGerantDecision' => auth()->user()->gerant->idGerant,
            'idServiceDestination' => $validated['idServiceDestination'],
            'idPrescripteurDestination' => $validated['idPrescripteurDestination'],
            'dateDecision' => now(),
        ]);

        $prescripteurUserId = $prescripteur?->gerant?->user?->idUser;
        if ($prescripteurUserId) {
            $patient = $reference->dossierPatient?->patient?->user;
            $patientNom = $patient ? $patient->prenom.' '.$patient->nom : 'Un patient';

            Notification::create([
                'idUser' => $prescripteurUserId,
                'type' => 'reference_transferee',
                'titre' => 'Référence transférée',
                'message' => "Référence {$reference->numeroReference} : {$patientNom} vous a été transféré(e) par le gérant.",
                'lu' => false,
                'data' => [
                    'idReference' => $reference->idReference,
                    'numeroReference' => $reference->numeroReference,
                ],
            ]);
        }

        $this->notifierPrescripteur($reference, 'acceptee');

        return response()->json([
            'data' => new ReferenceResource($reference->load([
                'prescripteur.gerant.user:idUser,nom,prenom',
                'dossierPatient.patient.user:idUser,nom,prenom',
                'serviceDestination',
                'prescripteurDestination.gerant.user:idUser,nom,prenom',
            ])),
            'message' => 'Référence transférée avec succès.',
        ]);
    }

    public function prescripteursDisponibles(int $idService): JsonResponse
    {
        $prescripteurs = Prescripteur::whereHas('gerant', fn ($q) => $q->where('idService', $idService))
            ->with('gerant.user:idUser,nom,prenom')
            ->get()
            ->map(fn ($p) => [
                'idPrescripteur' => $p->idPrescripteur,
                'nom' => $p->gerant?->user?->nom ?? '',
                'prenom' => $p->gerant?->user?->prenom ?? '',
                'specialite' => $p->specialite,
                'disponibilite' => $p->disponibilite,
            ]);

        return response()->json(['data' => $prescripteurs]);
    }

    private function notifierPrescripteur(Reference $reference, string $statut): void
    {
        $prescripteurUserId = $reference->prescripteur?->gerant?->user?->idUser;

        if ($prescripteurUserId === null) {
            return;
        }

        $label = $statut === 'acceptee' ? 'acceptée' : 'refusée';
        $message = "Votre référence {$reference->numeroReference} a été {$label}.";
        if ($statut === 'refusee' && $reference->motifRefus) {
            $message .= " Motif : {$reference->motifRefus}";
        }

        Notification::create([
            'idUser' => $prescripteurUserId,
            'type' => "reference_{$statut}",
            'titre' => 'Référence '.$label,
            'message' => $message,
            'lu' => false,
            'data' => [
                'idReference' => $reference->idReference,
                'numeroReference' => $reference->numeroReference,
                'statut' => $statut,
            ],
        ]);
    }
}
