<?php

declare(strict_types=1);

namespace App\Http\Controllers\Prescripteur;

use App\Http\Controllers\Controller;
use App\Http\Requests\Prescripteur\ContreReferenceRequest;
use App\Http\Requests\Prescripteur\CreateReferenceRequest;
use App\Models\Reference;
use App\Services\ReferenceService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ReferenceController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Reference::where('idPrescripteur', auth()->user()->prescripteur->idPrescripteur)
            ->with([
                'dossierPatient.patient.user:idUser,nom,prenom',
                'consultation',
            ]);

        if ($request->filled('type')) {
            $query->where('type', $request->type);
        }

        $references = $query->paginate(15);

        return response()->json($references);
    }

    public function store(CreateReferenceRequest $request, ReferenceService $referenceService): JsonResponse
    {
        $data = $request->validated();
        $data['idPrescripteur'] = auth()->user()->prescripteur->idPrescripteur;

        $reference = $referenceService->creerReference($data);

        return response()->json($reference, 201);
    }

    public function show(int $id): JsonResponse
    {
        $reference = Reference::with([
            'dossierPatient.patient.user:idUser,nom,prenom',
            'consultation',
        ])->findOrFail($id);

        return response()->json($reference);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $reference = Reference::findOrFail($id);
        $reference->update($request->only(['type', 'niveauUrgence', 'descriptionRef', 'structureDestination', 'statut']));

        return response()->json($reference->load([
            'dossierPatient.patient.user:idUser,nom,prenom',
            'consultation',
        ]));
    }

    public function destroy(int $id): JsonResponse
    {
        Reference::findOrFail($id)->delete();

        return response()->json(null, 204);
    }

    public function contreReference(ContreReferenceRequest $request, ReferenceService $referenceService): JsonResponse
    {
        $reference = $referenceService->creerContreReference($request->validated());

        return response()->json($reference, 201);
    }

    public function genererFiche(int $id): JsonResponse
    {
        return response()->json(['message' => 'PDF generation endpoint ready']);
    }
}
