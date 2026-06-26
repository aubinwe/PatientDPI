<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class LigneOrdonnance extends Model
{
    protected $table = 'lignes_ordonnance';

    protected $primaryKey = 'idLigne';

    public $timestamps = false;

    protected $fillable = [
        'idOrdonnance',
        'medicament',
        'posologie',
        'frequence',
        'duree',
        'voieAdministration',
        'prixUnitaire',
        'quantite',
        'instructions',
    ];

    public function ordonnance(): BelongsTo
    {
        return $this->belongsTo(Ordonnance::class, 'idOrdonnance', 'idOrdonnance');
    }
}
