<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\DossierPatient;
use App\Models\Patient;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

class DossierService
{
    public function creerDossier(int $idPatient): DossierPatient
    {
        Patient::query()->findOrFail($idPatient);

        $dossierExistant = $this->verifierExistenceDossier($idPatient);
        if ($dossierExistant !== null) {
            throw new \RuntimeException('Ce patient possède déjà un dossier.');
        }

        return DossierPatient::query()->create([
            'idPatient' => $idPatient,
            'numeroDossier' => $this->genererNumeroDossier(),
            'dateCreation' => Carbon::now(),
        ]);
    }

    public function verifierExistenceDossier(int $idPatient): ?DossierPatient
    {
        return DossierPatient::query()
            ->where('idPatient', $idPatient)
            ->first();
    }

    public function obtenirDossierComplet(int $idDossier): array
    {
        $dossier = DossierPatient::query()
            ->with([
                'patient.user',
                'antecedents',
                'consultations.prescripteur',
                'actesMedical.hospitalisation',
                'actesMedical.miseEnObservation',
                'references',
            ])
            ->findOrFail($idDossier);

        return $dossier->toArray();
    }

    public function genererNumeroDossier(): string
    {
        $annee = Carbon::now()->format('Y');
        $prefix = "DOS-{$annee}-";

        $last = (int) DossierPatient::withTrashed()
            ->where('numeroDossier', 'like', "{$prefix}%")
            ->max(DB::raw("CAST(SUBSTRING(numeroDossier, " . (strlen($prefix) + 1) . ") AS UNSIGNED)"));

        return sprintf('%s%05d', $prefix, $last + 1);
    }
}
