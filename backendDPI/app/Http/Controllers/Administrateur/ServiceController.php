<?php

declare(strict_types=1);

namespace App\Http\Controllers\Administrateur;

use App\Http\Controllers\Controller;
use App\Http\Requests\Administrateur\CreateServiceRequest;
use App\Models\Service;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ServiceController extends Controller
{
    public function index(): JsonResponse
    {
        $services = Service::query()
            ->with('structureSanitaire')
            ->paginate(20);

        return response()->json($services);
    }

    public function store(CreateServiceRequest $request): JsonResponse
    {
        $service = Service::query()->create($request->validated());

        return response()->json($service, 201);
    }

    public function show(int $id): JsonResponse
    {
        $service = Service::query()
            ->with('structureSanitaire')
            ->withCount('gerants')
            ->findOrFail($id);

        return response()->json($service);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $service = Service::query()->findOrFail($id);
        $service->update($request->only(['nomService', 'idSanitaire']));

        return response()->json($service);
    }

    public function destroy(int $id): JsonResponse
    {
        $service = Service::query()->findOrFail($id);

        if ($service->gerants()->count() > 0) {
            return response()->json([
                'message' => 'Impossible de supprimer ce service car il contient des gérants',
            ], 409);
        }

        $service->delete();

        return response()->json(['message' => 'Service supprimé avec succès']);
    }

    public function liste(): JsonResponse
    {
        $services = Service::query()
            ->with('structureSanitaire')
            ->orderBy('nomService')
            ->get(['idService', 'nomService', 'idSanitaire']);

        return response()->json([
            'data' => $services->map(fn (Service $s) => [
                'idService' => $s->idService,
                'nomService' => $s->nomService,
                'idSanitaire' => $s->idSanitaire,
                'nomSanitaire' => $s->structureSanitaire?->nomSanitaire,
            ]),
        ]);
    }
}
