<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class StructureSanitaireResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'idSanitaire' => $this->idSanitaire,
            'nomSanitaire' => $this->nomSanitaire,
            'typeStructure' => $this->typeStructure,
            'province' => $this->province,
            'region' => $this->region,
            'adresse' => $this->adresse,
            'telephone' => $this->telephone,
            'email' => $this->email,
            'statut' => $this->statut ?? 'actif',
            'services' => ServiceResource::collection($this->whenLoaded('services')),
            'createdAt' => $this->created_at,
        ];
    }
}
