<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class GerantResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'idGerant' => $this->idGerant,
            'matricule' => $this->matricule,
            'user' => new UtilisateurResource($this->whenLoaded('user')),
            'service' => new ServiceResource($this->whenLoaded('service')),
            'prescripteur' => new PrescripteurResource($this->whenLoaded('prescripteur')),
            'createdAt' => $this->created_at,
        ];
    }
}
