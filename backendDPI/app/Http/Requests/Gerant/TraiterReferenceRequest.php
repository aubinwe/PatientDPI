<?php

declare(strict_types=1);

namespace App\Http\Requests\Gerant;

use Illuminate\Foundation\Http\FormRequest;

class TraiterReferenceRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'idReference' => ['required', 'exists:references,idReference'],
            'statut' => ['required', 'in:acceptee,refusee'],
            'motifRefus' => ['required_if:statut,refusee', 'string'],
        ];
    }
}
