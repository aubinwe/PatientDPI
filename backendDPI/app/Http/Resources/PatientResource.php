<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PatientResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'idPatient' => $this->idPatient,
            'idUser' => $this->idUser,
            'lieuNaissance' => $this->lieuNaissance,
            'dateNaissance' => $this->dateNaissance,
            'groupeSanguin' => $this->groupeSanguin,
            'nomMere' => $this->nomMere,
            'prenomMere' => $this->prenomMere,
            'nomPere' => $this->nomPere,
            'prenomPere' => $this->prenomPere,
            'nomPersonnePrevenir' => $this->nomPersonnePrevenir,
            'prenomPersonnePrevenir' => $this->prenomPersonnePrevenir,
            'contactPrevenir' => $this->contactPrevenir,
            'relationPrevenir' => $this->relationPrevenir,
            'user' => new UtilisateurResource($this->whenLoaded('user')),
            'dossierPatient' => new DossierPatientResource($this->whenLoaded('dossierPatient')),
            'createdAt' => $this->created_at,
            'updatedAt' => $this->updated_at,
        ];
    }
}
