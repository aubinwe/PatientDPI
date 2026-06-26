<?php

declare(strict_types=1);

namespace App\Http\Controllers\Prescripteur;

use App\Http\Controllers\Controller;
use App\Models\LigneOrdonnance;
use App\Models\Ordonnance;
use App\Models\Sequence;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class OrdonnanceController extends Controller
{
    public function index(): JsonResponse
    {
        $ordonnances = Ordonnance::where('idPrescripteur', auth()->user()->prescripteur->idPrescripteur)
            ->with('dossierPatient.patient.user:idUser,nom,prenom', 'lignes')
            ->orderBy('created_at', 'desc')
            ->paginate(15);

        return response()->json([
            'data' => $ordonnances->items(),
            'meta' => [
                'current_page' => $ordonnances->currentPage(),
                'last_page' => $ordonnances->lastPage(),
                'per_page' => $ordonnances->perPage(),
                'total' => $ordonnances->total(),
            ],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'idConsultation' => ['required', 'exists:consultations,idConsultation'],
            'idDossier' => ['required', 'exists:dossier_patients,idDossier'],
            'valeur' => ['nullable', 'numeric', 'min:0'],
            'instructions' => ['nullable', 'string'],
            'dateValidite' => ['nullable', 'date', 'after_or_equal:today'],
            'lignes' => ['required', 'array', 'min:1'],
            'lignes.*.medicament' => ['required', 'string', 'max:200'],
            'lignes.*.posologie' => ['required', 'string', 'max:100'],
            'lignes.*.frequence' => ['required', 'string', 'max:100'],
            'lignes.*.duree' => ['required', 'string', 'max:100'],
            'lignes.*.voieAdministration' => ['nullable', 'string', 'max:50'],
            'lignes.*.prixUnitaire' => ['nullable', 'numeric', 'min:0'],
            'lignes.*.quantite' => ['nullable', 'integer', 'min:1'],
            'lignes.*.instructions' => ['nullable', 'string'],
        ]);

        $ordonnance = Ordonnance::create([
            'idConsultation' => $validated['idConsultation'],
            'idPrescripteur' => auth()->user()->prescripteur->idPrescripteur,
            'idDossier' => $validated['idDossier'],
            'numeroOrdonnance' => Sequence::prochain('ORD'),
            'valeur' => $validated['valeur'] ?? null,
            'instructions' => $validated['instructions'] ?? null,
            'datePrescription' => now(),
            'dateValidite' => $validated['dateValidite'] ?? null,
        ]);

        foreach ($validated['lignes'] as $ligne) {
            LigneOrdonnance::create([
                'idOrdonnance' => $ordonnance->idOrdonnance,
                ...$ligne,
            ]);
        }

        $ordonnance->load('lignes');

        return response()->json([
            'data' => $ordonnance,
            'message' => 'Ordonnance créée avec succès.',
        ], 201);
    }

    public function show(int $id): JsonResponse
    {
        $ordonnance = Ordonnance::with([
            'lignes',
            'consultation',
            'dossierPatient.patient.user:idUser,nom,prenom',
        ])->findOrFail($id);

        return response()->json(['data' => $ordonnance]);
    }

    public function genererPdf(int $id): JsonResponse
    {
        $ordonnance = Ordonnance::with([
            'lignes',
            'prescripteur.gerant.user:idUser,nom,prenom',
            'dossierPatient.patient.user:idUser,nom,prenom,sexe,telephone',
        ])->findOrFail($id);

        return response()->json([
            'message' => 'Fonctionnalité PDF à implémenter avec barryvdh/laravel-dompdf',
            'data' => $ordonnance,
        ]);
    }
}
