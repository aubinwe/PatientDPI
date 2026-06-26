<?php

declare(strict_types=1);

namespace App\Http\Controllers\Administrateur;

use App\Http\Controllers\Controller;
use App\Services\RegionsProvincesService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class RegionProvinceController extends Controller
{
    public function __construct(
        private readonly RegionsProvincesService $service,
    ) {}

    public function regions(): JsonResponse
    {
        return response()->json([
            'data' => $this->service->getRegions(),
        ]);
    }

    public function provinces(Request $request): JsonResponse
    {
        $request->validate(['region' => ['required', 'string']]);

        return response()->json([
            'data' => $this->service->getProvinces($request->region),
        ]);
    }

    public function all(): JsonResponse
    {
        return response()->json([
            'data' => $this->service->getAll(),
        ]);
    }
}
