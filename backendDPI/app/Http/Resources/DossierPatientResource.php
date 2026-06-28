<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class DossierPatientResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'idDossier' => $this->idDossier,
            'idPatient' => $this->idPatient,
            'numeroDossier' => $this->numeroDossier,
            'dateCreation' => $this->dateCreation,
            'statut' => $this->statut ?? 'actif',
            'patient' => new PatientResource($this->whenLoaded('patient')),
            'antecedents' => AntecedentResource::collection($this->whenLoaded('antecedents')),
            'consultations' => ConsultationResource::collection($this->whenLoaded('consultations')),
            'actesMedicaux' => ActeMedicalResource::collection($this->whenLoaded('actesMedical')),
            'ordonnances' => OrdonnanceResource::collection($this->whenLoaded('ordonnances')),
            'references' => ReferenceResource::collection($this->whenLoaded('references')),
            'createdAt' => $this->created_at,
            'updatedAt' => $this->updated_at,
        ];
    }
}
