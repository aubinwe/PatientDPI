<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ServiceResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'idService' => $this->idService,
            'idSanitaire' => $this->idSanitaire,
            'nomService' => $this->nomService,
            'description' => $this->description,
            'statut' => $this->statut ?? 'actif',
            'nombreLits' => $this->nombreLits,
            'structureSanitaire' => new StructureSanitaireResource($this->whenLoaded('structureSanitaire')),
            'gerants' => GerantResource::collection($this->whenLoaded('gerants')),
            'createdAt' => $this->created_at,
        ];
    }
}
