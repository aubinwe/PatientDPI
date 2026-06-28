<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class OrdonnanceResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'idOrdonnance' => $this->idOrdonnance,
            'numeroOrdonnance' => $this->numeroOrdonnance,
            'datePrescription' => $this->datePrescription,
            'dateValidite' => $this->dateValidite,
            'valeur' => $this->valeur,
            'instructions' => $this->instructions,
            'lignes' => LigneOrdonnanceResource::collection($this->whenLoaded('lignes')),
            'createdAt' => $this->created_at,
        ];
    }
}
