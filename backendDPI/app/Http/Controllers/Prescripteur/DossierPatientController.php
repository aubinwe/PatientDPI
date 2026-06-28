<?php

declare(strict_types=1);

namespace App\Http\Controllers\Prescripteur;

use App\Http\Controllers\Controller;
use App\Http\Resources\DossierPatientResource;
use App\Models\DossierPatient;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DossierPatientController extends Controller
{
    public function show(int $id): JsonResponse
    {
        $dossier = DossierPatient::with([
            'patient.user:idUser,nom,prenom,sexe,telephone,email,dateNaissance',
            'antecedents',
            'consultations',
            'actesMedical',
            'ordonnances.lignes',
            'references',
        ])->findOrFail($id);

        return response()->json([
            'data' => new DossierPatientResource($dossier),
        ]);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $dossier = DossierPatient::findOrFail($id);
        $patient = $dossier->patient;

        if ($patient === null) {
            return response()->json(['message' => 'Patient introuvable pour ce dossier.'], 404);
        }

        $validated = $request->validate([
            'groupeSanguin' => ['sometimes', 'nullable', 'string', 'max:5'],
            'lieuNaissance' => ['sometimes', 'nullable', 'string', 'max:100'],
            'nomMere' => ['sometimes', 'nullable', 'string', 'max:100'],
            'prenomMere' => ['sometimes', 'nullable', 'string', 'max:100'],
            'nomPere' => ['sometimes', 'nullable', 'string', 'max:100'],
            'prenomPere' => ['sometimes', 'nullable', 'string', 'max:100'],
            'nomPersonnePrevenir' => ['sometimes', 'nullable', 'string', 'max:100'],
            'prenomPersonnePrevenir' => ['sometimes', 'nullable', 'string', 'max:100'],
            'contactPrevenir' => ['sometimes', 'nullable', 'string', 'max:20'],
        ]);

        $patient->update($validated);

        return response()->json([
            'data' => new DossierPatientResource($dossier->load('patient.user:idUser,nom,prenom,sexe,telephone,email,dateNaissance')),
            'message' => 'Dossier patient mis à jour.',
        ]);
    }
}
