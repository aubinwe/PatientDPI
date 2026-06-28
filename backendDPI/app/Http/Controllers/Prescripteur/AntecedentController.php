<?php

declare(strict_types=1);

namespace App\Http\Controllers\Prescripteur;

use App\Http\Controllers\Controller;
use App\Http\Resources\AntecedentResource;
use App\Models\Antecedent;
use App\Services\AntecedentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AntecedentController extends Controller
{
    public function __construct(
        private readonly AntecedentService $antecedentService,
    ) {}

    public function index(int $idDossier): JsonResponse
    {
        $antecedents = Antecedent::where('idDossier', $idDossier)
            ->orderBy('dateDeclaration', 'desc')
            ->get();

        return response()->json([
            'data' => AntecedentResource::collection($antecedents),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'idDossier' => ['required', 'exists:dossier_patients,idDossier'],
            'typeAntecedent' => ['required', 'in:medical,chirurgical,familial,allergique,gyneco_obstetrical'],
            'description' => ['required', 'string', 'min:5'],
            'dateDeclaration' => ['nullable', 'date'],
        ]);

        $antecedent = $this->antecedentService->creerSiAbsent(
            idDossier: $validated['idDossier'],
            typeAntecedent: $validated['typeAntecedent'],
            description: $validated['description'],
            idPrescripteur: auth()->user()->prescripteur->idPrescripteur,
            dateDeclaration: $validated['dateDeclaration'] ?? null,
        );

        if ($antecedent === null) {
            return response()->json([
                'message' => 'Un antécédent similaire existe déjà pour ce patient.',
            ], 409);
        }

        return response()->json([
            'data' => new AntecedentResource($antecedent),
            'message' => 'Antécédent ajouté.',
        ], 201);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $antecedent = Antecedent::findOrFail($id);

        $validated = $request->validate([
            'typeAntecedent' => ['sometimes', 'in:medical,chirurgical,familial,allergique,gyneco_obstetrical'],
            'description' => ['sometimes', 'string', 'min:5'],
            'dateDeclaration' => ['sometimes', 'date'],
        ]);

        $antecedent->update($validated);

        return response()->json([
            'data' => new AntecedentResource($antecedent),
            'message' => 'Antécédent mis à jour.',
        ]);
    }

    public function destroy(int $id): JsonResponse
    {
        $antecedent = Antecedent::findOrFail($id);
        $antecedent->delete();

        return response()->json(['message' => 'Antécédent supprimé.']);
    }
}
