<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class HospitalisationResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'idHospitalisation' => $this->idHospitalisation,
            'idActe' => $this->idActe,
            'dateAdmission' => $this->dateAdmission?->format('Y-m-d H:i'),
            'typeAdmission' => $this->typeAdmission,
            'statutHospi' => $this->statutHospi,
            'chambre' => $this->chambre,
            'lit' => $this->lit,
            'dateEntreePrevue' => $this->dateEntreePrevue,
            'dateSortiePrevue' => $this->dateSortiePrevue,
            'dateSortieReelle' => $this->dateSortieReelle,
            'modeEntree' => $this->modeEntree,
            'modeSortie' => $this->modeSortie,
            'acteMedical' => new ActeMedicalResource($this->whenLoaded('acteMedical')),
            'createdAt' => $this->created_at,
            'updatedAt' => $this->updated_at,
        ];
    }
}
