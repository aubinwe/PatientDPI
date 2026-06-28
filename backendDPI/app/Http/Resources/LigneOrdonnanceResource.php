<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class LigneOrdonnanceResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'idLigneOrdonnance' => $this->idLigneOrdonnance,
            'medicament' => $this->medicament,
            'posologie' => $this->posologie,
            'frequence' => $this->frequence,
            'duree' => $this->duree,
            'voieAdministration' => $this->voieAdministration,
            'prixUnitaire' => $this->prixUnitaire,
            'quantite' => $this->quantite,
            'instructions' => $this->instructions,
        ];
    }
}
