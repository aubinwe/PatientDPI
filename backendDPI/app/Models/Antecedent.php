<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Antecedent extends Model
{
    use HasFactory;

    protected $table = 'antecedents';

    protected $primaryKey = 'idAntecedent';

    protected $fillable = [
        'idDossier',
        'idPrescripteur',
        'typeAntecedent',
        'description',
        'dateDeclaration',
    ];

    protected $casts = [
        'dateDeclaration' => 'date',
    ];

    public function dossierPatient(): BelongsTo
    {
        return $this->belongsTo(DossierPatient::class, 'idDossier', 'idDossier');
    }
}
