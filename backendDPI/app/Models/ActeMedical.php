<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;

class ActeMedical extends Model
{
    use HasFactory;

    protected $table = 'actes_medicals';

    protected $primaryKey = 'idActe';

    protected $fillable = [
        'idDossier',
        'idPrescripteur',
        'dateDebut',
        'dateFin',
        'motif',
        'type_acte',
        'statut',
    ];

    protected $casts = [
        'dateDebut' => 'date',
        'dateFin' => 'date',
    ];

    public function dossierPatient(): BelongsTo
    {
        return $this->belongsTo(DossierPatient::class, 'idDossier', 'idDossier');
    }

    public function prescripteur(): BelongsTo
    {
        return $this->belongsTo(Prescripteur::class, 'idPrescripteur', 'idPrescripteur');
    }

    public function hospitalisation(): HasOne
    {
        return $this->hasOne(Hospitalisation::class, 'idActe', 'idActe');
    }

    public function miseEnObservation(): HasOne
    {
        return $this->hasOne(MiseEnObservation::class, 'idActe', 'idActe');
    }
}
