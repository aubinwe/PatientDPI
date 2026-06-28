<?php

declare(strict_types=1);

namespace App\Http\Controllers\Prescripteur;

use App\Http\Controllers\Controller;
use App\Models\LigneOrdonnance;
use App\Models\Ordonnance;
use App\Models\Sequence;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;

class OrdonnanceController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Ordonnance::where('idPrescripteur', auth()->user()->prescripteur->idPrescripteur)
            ->with('dossierPatient.patient.user:idUser,nom,prenom', 'lignes');

        if ($request->filled('search')) {
            $search = $request->input('search');
            $query->whereHas('dossierPatient', function ($q) use ($search): void {
                $q->where('numeroDossier', 'like', "%{$search}%")
                    ->orWhereHas('patient.user', function ($q2) use ($search): void {
                        $q2->where('nom', 'like', "%{$search}%")
                            ->orWhere('prenom', 'like', "%{$search}%");
                    });
            });
        }

        $ordonnances = $query->orderBy('created_at', 'desc')->paginate(15);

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

        $ordonnance = DB::transaction(function () use ($validated): Ordonnance {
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

            return $ordonnance;
        });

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

    public function genererPdf(int $id): Response
    {
        $ordonnance = Ordonnance::with([
            'lignes',
            'prescripteur.gerant.user:idUser,nom,prenom',
            'prescripteur.gerant.service:idService,nomService',
            'prescripteur.gerant.service.structureSanitaire:idSanitaire,nomSanitaire,region',
            'dossierPatient.patient.user:idUser,nom,prenom,sexe,telephone',
            'consultation',
        ])->findOrFail($id);

        $patient = $ordonnance->dossierPatient?->patient?->user;
        $prescripteur = $ordonnance->prescripteur?->gerant?->user;
        $lignes = $ordonnance->lignes;
        $structure = $ordonnance->prescripteur?->gerant?->service?->structureSanitaire;
        $service = $ordonnance->prescripteur?->gerant?->service;

        $pdf = Pdf::loadView('pdf.ordonnance', compact('ordonnance', 'patient', 'prescripteur', 'lignes', 'structure', 'service'));

        return $pdf->download("ordonnance-{$ordonnance->numeroOrdonnance}.pdf");
    }
}
