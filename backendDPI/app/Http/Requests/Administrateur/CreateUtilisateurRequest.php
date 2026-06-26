<?php

declare(strict_types=1);

namespace App\Http\Requests\Administrateur;

use Illuminate\Foundation\Http\FormRequest;

class CreateUtilisateurRequest extends FormRequest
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
            'role' => ['required', 'in:patient,gerant,prescripteur,administrateur'],
            'idService' => [
                'required_if:role,gerant|required_if:role,prescripteur',
                'exists:services,idService',
            ],
            'specialite' => ['required_if:role,prescripteur', 'string'],
        ];
    }
}
