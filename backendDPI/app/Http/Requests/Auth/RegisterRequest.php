<?php

namespace App\Http\Requests\Auth;

use Illuminate\Foundation\Http\FormRequest;

class RegisterRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'nom' => ['required', 'string', 'max:255'],
            'prenom' => ['required', 'string', 'max:255'],
            'sexe' => ['required', 'in:M,F'],
            'role' => ['required', 'in:patient,gerant,prescripteur'],
            'telephone' => ['required', 'string', 'unique:users,telephone', 'max:20'],
            'email' => ['required', 'email', 'unique:users,email', 'max:255'],
            'password' => ['required', 'string', 'min:6', 'confirmed'],
            'lieuNaissance' => ['required_if:role,patient', 'string', 'max:255'],
            'dateNaissance' => ['required_if:role,patient', 'date'],
            'specialite' => ['required_if:role,prescripteur', 'nullable', 'string', 'max:100'],
            'idService' => ['required_if:role,prescripteur', 'nullable', 'integer', 'exists:services,idService'],
        ];
    }

    public function messages(): array
    {
        return [
            'telephone.unique' => 'Ce numéro de téléphone est déjà utilisé.',
            'email.unique' => 'Cet email est déjà utilisé.',
            'password.confirmed' => 'La confirmation du mot de passe ne correspond pas.',
            'password.min' => 'Le mot de passe doit contenir au moins 6 caractères.',
            'idService.exists' => 'Le service sélectionné n\'existe pas.',
            'specialite.required_if' => 'La spécialité est requise pour un prescripteur.',
            'idService.required_if' => 'Le service est requis pour un prescripteur.',
        ];
    }
}
