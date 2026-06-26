<?php

declare(strict_types=1);

namespace App\Http\Controllers\Administrateur;

use App\Http\Controllers\Controller;
use App\Http\Resources\StructureSanitaireResource;
use App\Models\StructureSanitaire;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class StructureController extends Controller
{
    public function index(): JsonResponse
    {
        $structures = StructureSanitaire::with('services')
            ->orderBy('nomSanitaire')
            ->paginate(15);

        return response()->json([
            'data' => StructureSanitaireResource::collection($structures),
            'meta' => [
                'current_page' => $structures->currentPage(),
                'last_page' => $structures->lastPage(),
                'per_page' => $structures->perPage(),
                'total' => $structures->total(),
            ],
            'links' => [
                'first' => $structures->url(1),
                'last' => $structures->url($structures->lastPage()),
                'prev' => $structures->previousPageUrl(),
                'next' => $structures->nextPageUrl(),
            ],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'nomSanitaire' => ['required', 'string', 'max:150'],
            'typeStructure' => ['required', 'in:CSPS,CMA,CHR,CHU'],
            'province' => ['nullable', 'string', 'max:100'],
            'region' => ['nullable', 'string', 'max:100'],
            'adresse' => ['nullable', 'string', 'max:255'],
            'telephone' => ['nullable', 'string', 'max:20'],
            'email' => ['nullable', 'email', 'max:100'],
        ]);

        $structure = StructureSanitaire::create($validated);

        return response()->json([
            'data' => new StructureSanitaireResource($structure),
            'message' => 'Structure sanitaire créée avec succès.',
        ], 201);
    }

    public function show(int $id): JsonResponse
    {
        $structure = StructureSanitaire::with('services')->findOrFail($id);

        return response()->json([
            'data' => new StructureSanitaireResource($structure),
        ]);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $structure = StructureSanitaire::findOrFail($id);

        $validated = $request->validate([
            'nomSanitaire' => ['sometimes', 'string', 'max:150'],
            'typeStructure' => ['sometimes', 'in:CSPS,CMA,CHR,CHU'],
            'province' => ['nullable', 'string', 'max:100'],
            'region' => ['nullable', 'string', 'max:100'],
            'adresse' => ['nullable', 'string', 'max:255'],
            'telephone' => ['nullable', 'string', 'max:20'],
            'email' => ['nullable', 'email', 'max:100'],
            'statut' => ['sometimes', 'in:actif,inactif'],
        ]);

        $structure->update($validated);

        return response()->json([
            'data' => new StructureSanitaireResource($structure),
            'message' => 'Structure mise à jour.',
        ]);
    }

    public function destroy(int $id): JsonResponse
    {
        $structure = StructureSanitaire::findOrFail($id);
        $structure->update(['statut' => 'inactif']);

        return response()->json(['message' => 'Structure désactivée.']);
    }

    public function liste(): JsonResponse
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
}
