<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class MiseEnObservationResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'idObservation' => $this->idObservation,
            'idActe' => $this->idActe,
            'statutObservation' => $this->statutObservation,
            'dureeObservation' => $this->dureeObservation,
            'signesVitaux' => $this->signesVitaux,
            'evolution' => $this->evolution,
            'acteMedical' => new ActeMedicalResource($this->whenLoaded('acteMedical')),
            'createdAt' => $this->created_at,
            'updatedAt' => $this->updated_at,
        ];
    }
}
