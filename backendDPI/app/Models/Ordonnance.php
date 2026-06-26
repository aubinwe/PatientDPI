<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Ordonnance extends Model
{
    use SoftDeletes;

    protected $table = 'ordonnances';

    protected $primaryKey = 'idOrdonnance';

    protected $fillable = [
        'idConsultation',
        'idPrescripteur',
        'idDossier',
        'numeroOrdonnance',
        'valeur',
        'instructions',
        'datePrescription',
        'dateValidite',
    ];

    protected $casts = [
        'datePrescription' => 'date',
        'dateValidite' => 'date',
    ];

    public function consultation(): BelongsTo
    {
        return $this->belongsTo(Consultation::class, 'idConsultation', 'idConsultation');
    }

    public function prescripteur(): BelongsTo
    {
        return $this->belongsTo(Prescripteur::class, 'idPrescripteur', 'idPrescripteur');
    }

    public function dossierPatient(): BelongsTo
    {
        return $this->belongsTo(DossierPatient::class, 'idDossier', 'idDossier');
    }

    public function lignes(): HasMany
    {
        return $this->hasMany(LigneOrdonnance::class, 'idOrdonnance', 'idOrdonnance');
    }
}
