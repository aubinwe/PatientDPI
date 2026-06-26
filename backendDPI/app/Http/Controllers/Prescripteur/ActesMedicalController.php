<?php

declare(strict_types=1);

namespace App\Http\Controllers\Prescripteur;

use App\Http\Controllers\Controller;
use App\Models\ActeMedical;
use Illuminate\Http\JsonResponse;

class ActesMedicalController extends Controller
{
    public function index(): JsonResponse
    {
        $actes = ActeMedical::where('idPrescripteur', auth()->user()->prescripteur->idPrescripteur)
            ->with(['hospitalisation', 'miseEnObservation'])
            ->paginate();

        return response()->json($actes);
    }

    public function show(int $id): JsonResponse
    {
        $acte = ActeMedical::with(['prescripteur', 'dossierPatient.patient', 'hospitalisation', 'miseEnObservation'])
            ->findOrFail($id);

        return response()->json($acte);
    }

    public function destroy(int $id): JsonResponse
    {
        ActeMedical::findOrFail($id)->delete();

        return response()->json(null, 204);
    }
}
