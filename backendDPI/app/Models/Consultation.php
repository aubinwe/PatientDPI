<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Consultation extends Model
{
    use HasFactory, SoftDeletes;

    protected $table = 'consultations';

    protected $primaryKey = 'idConsultation';

    protected $fillable = [
        'idPrescripteur',
        'idDossier',
        'symptome',
        'anamnese',
        'examenClinique',
        'typeConsultation',
        'poids',
        'taille',
        'tensionArterielle',
        'temperature',
        'frequenceCardiaque',
        'saturationO2',
        'diagnostic',
        'ordonnance',
        'dateConsultation',
    ];

    protected $casts = [
        'dateConsultation' => 'datetime',
    ];

    public function prescripteur(): BelongsTo
    {
        return $this->belongsTo(Prescripteur::class, 'idPrescripteur', 'idPrescripteur');
    }

    public function dossierPatient(): BelongsTo
    {
        return $this->belongsTo(DossierPatient::class, 'idDossier', 'idDossier');
    }

    public function references(): HasMany
    {
        return $this->hasMany(Reference::class, 'idConsultation', 'idConsultation');
    }
}
