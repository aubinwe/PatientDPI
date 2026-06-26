<?php

declare(strict_types=1);

namespace App\Http\Controllers\Prescripteur;

use App\Http\Controllers\Controller;
use App\Models\Consultation;
use App\Models\Hospitalisation;
use App\Models\MiseEnObservation;
use App\Models\Reference;
use Illuminate\Http\JsonResponse;

class DashboardController extends Controller
{
    public function statistiques(): JsonResponse
    {
        $idPrescripteur = auth()->user()->prescripteur->idPrescripteur;

        return response()->json([
            'data' => [
                'consultationsDuJour' => Consultation::where('idPrescripteur', $idPrescripteur)
                    ->whereDate('created_at', today())->count(),
                'patientsHospitalises' => Hospitalisation::whereHas('acteMedical', fn ($q) => $q
                    ->where('idPrescripteur', $idPrescripteur)
                )->where('statutHospi', 'en_cours')->count(),
                'misesEnObservation' => MiseEnObservation::whereHas('acteMedical', fn ($q) => $q
                    ->where('idPrescripteur', $idPrescripteur)
                )->where('statutObservation', 'en_cours')->count(),
                'referencesEmises' => Reference::where('idPrescripteur', $idPrescripteur)
                    ->where('type', 'reference')->count(),
                'contreReferences' => Reference::where('idPrescripteur', $idPrescripteur)
                    ->where('type', 'contre_reference')->count(),
                'consultationsTerminees' => Consultation::where('idPrescripteur', $idPrescripteur)
                    ->whereNotNull('diagnostic')->count(),
            ],
        ]);
    }
}
