<?php

declare(strict_types=1);

namespace App\Http\Requests\Prescripteur;

use Illuminate\Foundation\Http\FormRequest;

class CreateObservationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'idDossier' => ['required', 'exists:dossier_patients,idDossier'],
            'motif' => ['required', 'string'],
            'dureeObservation' => ['required', 'integer', 'min:1'],
        ];
    }
}
