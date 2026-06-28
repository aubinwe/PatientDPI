<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ReferenceResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'idReference' => $this->idReference,
            'idConsultation' => $this->idConsultation,
            'idDossier' => $this->idDossier,
            'idPrescripteur' => $this->idPrescripteur,
            'idGerantDecision' => $this->idGerantDecision,
            'idServiceDestination' => $this->idServiceDestination,
            'idPrescripteurDestination' => $this->idPrescripteurDestination,
            'numeroReference' => $this->numeroReference,
            'type' => $this->type,
            'niveauUrgence' => $this->niveauUrgence,
            'descriptionRef' => $this->descriptionRef,
            'structureDepart' => $this->structureDepart,
            'structureDestination' => $this->structureDestination,
            'statut' => $this->statut,
            'motifRefus' => $this->motifRefus,
            'dateDecision' => $this->dateDecision,
            'consultation' => new ConsultationResource($this->whenLoaded('consultation')),
            'dossierPatient' => new DossierPatientResource($this->whenLoaded('dossierPatient')),
            'prescripteur' => new PrescripteurResource($this->whenLoaded('prescripteur')),
            'createdAt' => $this->created_at,
            'updatedAt' => $this->updated_at,
        ];
    }
}
