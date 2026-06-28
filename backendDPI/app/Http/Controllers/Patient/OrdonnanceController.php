<?php

declare(strict_types=1);

namespace App\Http\Controllers\Patient;

use App\Http\Controllers\Controller;
use App\Models\Ordonnance;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\Response;

class OrdonnanceController extends Controller
{
    public function downloadPdf(int $id): Response
    {
        $ordonnance = Ordonnance::with([
            'lignes',
            'prescripteur.gerant.user:idUser,nom,prenom',
            'prescripteur.gerant.service:idService,nomService',
            'prescripteur.gerant.service.structureSanitaire:idSanitaire,nomSanitaire,region',
            'dossierPatient.patient.user:idUser,nom,prenom,sexe,telephone',
            'consultation',
        ])->findOrFail($id);

        $patient = auth()->user()->patient;

        if ($patient === null || $ordonnance->dossierPatient->idPatient !== $patient->idPatient) {
            abort(403, 'Accès non autorisé à cette ordonnance.');
        }

        $user = $ordonnance->dossierPatient?->patient?->user;
        $prescripteur = $ordonnance->prescripteur?->gerant?->user;
        $lignes = $ordonnance->lignes;
        $structure = $ordonnance->prescripteur?->gerant?->service?->structureSanitaire ?? null;
        $service = $ordonnance->prescripteur?->gerant?->service ?? null;

        $pdf = Pdf::loadView('pdf.ordonnance', [
            'ordonnance' => $ordonnance,
            'patient' => $user,
            'prescripteur' => $prescripteur,
            'lignes' => $lignes,
            'structure' => $structure,
            'service' => $service,
        ]);

        return $pdf->download("ordonnance-{$ordonnance->numeroOrdonnance}.pdf");
    }
}
