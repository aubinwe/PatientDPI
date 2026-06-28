<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PrescripteurResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $gerantLoaded = $this->relationLoaded('gerant');
        $userLoaded = $gerantLoaded && $this->gerant->relationLoaded('user');

        return [
            'idPrescripteur' => $this->idPrescripteur,
            'specialite' => $this->specialite,
            'numeroOrdre' => $this->numeroOrdre,
            'disponibilite' => $this->disponibilite ?? 'disponible',
            'user' => $userLoaded ? new UtilisateurResource($this->gerant->user) : null,
            'gerant' => new GerantResource($this->whenLoaded('gerant')),
            'createdAt' => $this->created_at,
        ];
    }
}
