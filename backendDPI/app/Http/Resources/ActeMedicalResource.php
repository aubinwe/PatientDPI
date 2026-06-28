<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ActeMedicalResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'idActe' => $this->idActe,
            'idDossier' => $this->idDossier,
            'idPrescripteur' => $this->idPrescripteur,
            'type_acte' => $this->type_acte,
            'motif' => $this->motif,
            'dateDebut' => $this->dateDebut,
            'dateFin' => $this->dateFin,
            'statut' => $this->statut ?? 'en_cours',
            'dossierPatient' => new DossierPatientResource($this->whenLoaded('dossierPatient')),
            'hospitalisation' => new HospitalisationResource($this->whenLoaded('hospitalisation')),
            'miseEnObservation' => new MiseEnObservationResource($this->whenLoaded('miseEnObservation')),
            'prescripteur' => new PrescripteurResource($this->whenLoaded('prescripteur')),
            'createdAt' => $this->created_at,
        ];
    }
}
