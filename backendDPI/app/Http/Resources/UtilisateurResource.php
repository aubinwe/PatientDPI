<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class UtilisateurResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'idUser' => $this->idUser,
            'nom' => $this->nom,
            'prenom' => $this->prenom,
            'sexe' => $this->sexe,
            'telephone' => $this->telephone,
            'email' => $this->email,
            'role' => $this->role,
            'statut' => $this->statut ?? 'actif',
            'derniereConnexion' => $this->derniere_connexion,
            'createdAt' => $this->created_at,
        ];
    }
}
