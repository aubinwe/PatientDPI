<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PrescripteurResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'idPrescripteur' => $this->idPrescripteur,
            'specialite' => $this->specialite,
            'numeroOrdre' => $this->numeroOrdre,
            'user' => new UtilisateurResource($this->whenLoaded('gerant.user')),
            'gerant' => new GerantResource($this->whenLoaded('gerant')),
            'createdAt' => $this->created_at,
        ];
    }
}
