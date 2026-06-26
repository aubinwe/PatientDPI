<?php

declare(strict_types=1);

namespace App\Http\Controllers\Administrateur;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Services\StatistiquesService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminController extends Controller
{
    public function statistiques(StatistiquesService $statistiquesService): JsonResponse
    {
        return response()->json([
            'data' => $statistiquesService->statistiquesGlobales(),
        ]);
    }

    public function audit(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
            'action' => ['sometimes', 'string'],
            'table' => ['sometimes', 'string'],
            'date_debut' => ['sometimes', 'date'],
            'date_fin' => ['sometimes', 'date', 'after_or_equal:date_debut'],
            'idUser' => ['sometimes', 'integer', 'exists:users,idUser'],
        ]);

        $query = AuditLog::with('user:idUser,nom,prenom,email,role');

        if (! empty($validated['action'])) {
            $query->where('action', $validated['action']);
        }
        if (! empty($validated['table'])) {
            $query->where('table_concernee', $validated['table']);
        }
        if (! empty($validated['idUser'])) {
            $query->where('idUser', $validated['idUser']);
        }
        if (! empty($validated['date_debut'])) {
            $query->whereDate('created_at', '>=', $validated['date_debut']);
        }
        if (! empty($validated['date_fin'])) {
            $query->whereDate('created_at', '<=', $validated['date_fin']);
        }

        $logs = $query->orderBy('created_at', 'desc')
            ->paginate($validated['per_page'] ?? 25);

        return response()->json([
            'data' => $logs->items(),
            'meta' => [
                'current_page' => $logs->currentPage(),
                'last_page' => $logs->lastPage(),
                'per_page' => $logs->perPage(),
                'total' => $logs->total(),
            ],
        ]);
    }

    public function rapportMensuel(Request $request): JsonResponse
    {
        $request->validate(['mois' => ['sometimes', 'date_format:Y-m']]);

        $mois = $request->mois ?? now()->format('Y-m');

        return response()->json([
            'message' => 'Rapport mensuel à générer avec barryvdh/laravel-dompdf',
            'mois' => $mois,
        ]);
    }

    public function rapportStructures(): JsonResponse
    {
        return response()->json([
            'message' => 'Comparatif des structures à implémenter.',
        ]);
    }
}
