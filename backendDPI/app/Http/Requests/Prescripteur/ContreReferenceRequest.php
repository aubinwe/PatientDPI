<?php

declare(strict_types=1);

namespace App\Http\Requests\Prescripteur;

use Illuminate\Foundation\Http\FormRequest;

class ContreReferenceRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'idReference' => ['required', 'exists:references,idReference'],
            'descriptionRef' => ['required', 'string'],
            'structureDestination' => ['required', 'string'],
        ];
    }
}
