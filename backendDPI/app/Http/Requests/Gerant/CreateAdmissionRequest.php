<?php

declare(strict_types=1);

namespace App\Http\Requests\Gerant;

use App\Models\DossierPatient;
use App\Models\Hospitalisation;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;

class CreateAdmissionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'idPatient' => ['required', 'exists:patients,idPatient'],
            'idPrescripteur' => ['nullable', 'exists:prescripteurs,idPrescripteur'],
            'motif' => ['required', 'string'],
            'dateAdmission' => ['nullable', 'date'],
            'typeAdmission' => ['nullable', 'in:urgence,programme,pas_urgence'],
        ];
    }

    protected function withValidator(Validator $validator): void
    {
        $validator->after(function ($validator) {
            $idPatient = $this->input('idPatient');
            $dossier = DossierPatient::where('idPatient', $idPatient)->first();

            if ($dossier === null) {
                $validator->errors()->add('idPatient', 'Ce patient n\'a pas de dossier.');

                return;
            }

            $active = Hospitalisation::whereHas('acteMedical', fn ($q) => $q->where('idDossier', $dossier->idDossier))
                ->where('statutHospi', 'en_cours')
                ->exists();

            if ($active) {
                $validator->errors()->add('idPatient', 'Ce patient a déjà une admission active.');
            }
        });
    }
}
