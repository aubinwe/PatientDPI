<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AntecedentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'idAntecedent' => $this->idAntecedent,
            'idDossier' => $this->idDossier,
            'idPrescripteur' => $this->idPrescripteur,
            'typeAntecedent' => $this->typeAntecedent,
            'description' => $this->description,
            'dateDeclaration' => $this->dateDeclaration,
            'createdAt' => $this->created_at,
        ];
    }
}
