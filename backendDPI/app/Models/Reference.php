<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Reference extends Model
{
    use HasFactory;

    protected $table = 'references';

    protected $primaryKey = 'idReference';

    protected $fillable = [
        'idConsultation',
        'idDossier',
        'idPrescripteur',
        'idGerantDecision',
        'idServiceDestination',
        'idPrescripteurDestination',
        'type',
        'niveauUrgence',
        'descriptionRef',
        'structureDepart',
        'structureDestination',
        'statut',
        'motifRefus',
        'dateDecision',
        'numeroReference',
    ];

    protected $casts = [
        'dateDecision' => 'datetime',
    ];

    public function consultation(): BelongsTo
    {
        return $this->belongsTo(Consultation::class, 'idConsultation', 'idConsultation');
    }

    public function dossierPatient(): BelongsTo
    {
        return $this->belongsTo(DossierPatient::class, 'idDossier', 'idDossier');
    }

    public function prescripteur(): BelongsTo
    {
        return $this->belongsTo(Prescripteur::class, 'idPrescripteur', 'idPrescripteur');
    }

    public function gerantDecision(): BelongsTo
    {
        return $this->belongsTo(Gerant::class, 'idGerantDecision', 'idGerant');
    }

    public function serviceDestination(): BelongsTo
    {
        return $this->belongsTo(Service::class, 'idServiceDestination', 'idService');
    }

    public function prescripteurDestination(): BelongsTo
    {
        return $this->belongsTo(Prescripteur::class, 'idPrescripteurDestination', 'idPrescripteur');
    }
}
