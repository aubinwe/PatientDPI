<?php

declare(strict_types=1);

namespace App\Http\Requests\Prescripteur;

use Illuminate\Foundation\Http\FormRequest;

class CreateReferenceRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'idConsultation' => ['required', 'exists:consultations,idConsultation'],
            'idDossier' => ['required', 'exists:dossier_patients,idDossier'],
            'type' => ['required', 'in:reference,contre_reference'],
            'niveauUrgence' => ['required', 'in:urgent,semi_urgent,non_urgent'],
            'descriptionRef' => ['required', 'string'],
            'structureDepart' => ['required', 'string', 'max:255'],
            'structureDestination' => ['required', 'string', 'max:255'],
        ];
    }
}
