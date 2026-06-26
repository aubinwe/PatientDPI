<?php

declare(strict_types=1);

namespace App\Http\Controllers\Gerant;

use App\Http\Controllers\Controller;
use App\Http\Resources\ReferenceResource;
use App\Models\Reference;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ReferenceController extends Controller
{
    public function index(): JsonResponse
    {
        $references = Reference::where('statut', 'en_attente')
            ->with([
                'prescripteur.gerant.user:idUser,nom,prenom',
                'dossierPatient.patient.user:idUser,nom,prenom',
                'consultation',
            ])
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

        return response()->json([
            'data' => new ReferenceResource($reference->load([
                'prescripteur.gerant.user:idUser,nom,prenom',
                'dossierPatient.patient.user:idUser,nom,prenom',
            ])),
            'message' => 'Référence refusée.',
        ]);
    }
}
