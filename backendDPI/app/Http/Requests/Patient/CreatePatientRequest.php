<?php

declare(strict_types=1);

namespace App\Http\Requests\Patient;

use Illuminate\Foundation\Http\FormRequest;

class CreatePatientRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'nom' => ['required'],
            'prenom' => ['required'],
            'sexe' => ['required', 'in:M,F'],
            'telephone' => ['required', 'unique:users'],
            'email' => ['required', 'unique:users'],
            'password' => ['required', 'min:6'],
            'lieuNaissance' => ['required'],
            'dateNaissance' => ['required', 'date'],
            'nomMere' => ['nullable'],
            'prenomMere' => ['nullable'],
            'nomPere' => ['nullable'],
            'prenomPere' => ['nullable'],
            'nomPersonnePrevenir' => ['nullable'],
            'prenomPersonnePrevenir' => ['nullable'],
            'contactPrevenir' => ['nullable'],
        ];
    }
}
