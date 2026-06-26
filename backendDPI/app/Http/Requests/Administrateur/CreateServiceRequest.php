<?php

declare(strict_types=1);

namespace App\Http\Requests\Administrateur;

use Illuminate\Foundation\Http\FormRequest;

class CreateServiceRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'nomService' => ['required', 'string'],
            'idSanitaire' => ['required', 'exists:structure_sanitaires,idSanitaire'],
        ];
    }
}
