<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ConsultationResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'idConsultation' => $this->idConsultation,
            'idPrescripteur' => $this->idPrescripteur,
            'idDossier' => $this->idDossier,
            'symptome' => $this->symptome,
            'anamnese' => $this->anamnese,
            'examenClinique' => $this->examenClinique,
            'diagnostic' => $this->diagnostic,
            'typeConsultation' => $this->typeConsultation,
            'poids' => $this->poids,
            'taille' => $this->taille,
            'imc' => $this->poids && $this->taille
                ? round($this->poids / (($this->taille / 100) ** 2), 1)
                : null,
            'tensionArterielle' => $this->tensionArterielle,
            'temperature' => $this->temperature,
            'frequenceCardiaque' => $this->frequenceCardiaque,
            'saturationO2' => $this->saturationO2,
            'dateConsultation' => $this->dateConsultation,
            'ordonnance' => $this->ordonnance,
            'prescripteur' => new PrescripteurResource($this->whenLoaded('prescripteur')),
            'dossierPatient' => new DossierPatientResource($this->whenLoaded('dossierPatient')),
            'references' => ReferenceResource::collection($this->whenLoaded('references')),
            'createdAt' => $this->created_at,
            'updatedAt' => $this->updated_at,
        ];
    }
}
