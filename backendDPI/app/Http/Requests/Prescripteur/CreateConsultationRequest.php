<?php

declare(strict_types=1);

namespace App\Http\Requests\Prescripteur;

use Illuminate\Foundation\Http\FormRequest;

class CreateConsultationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'idDossier' => ['required', 'exists:dossier_patients,idDossier'],
            'symptome' => ['required', 'string'],
            'diagnostic' => ['nullable', 'string'],
            'ordonnance' => ['nullable', 'string'],
        ];
    }
}
