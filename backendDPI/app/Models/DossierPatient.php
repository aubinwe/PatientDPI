<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class DossierPatient extends Model
{
    use HasFactory, SoftDeletes;

    protected $table = 'dossier_patients';

    protected $primaryKey = 'idDossier';

    protected $fillable = [
        'idPatient',
        'dateCreation',
        'numeroDossier',
        'idGerantCreateur',
        'statut',
    ];

    protected $casts = [
        'dateCreation' => 'date',
    ];

    public function patient(): BelongsTo
    {
        return $this->belongsTo(Patient::class, 'idPatient', 'idPatient');
    }

    public function antecedents(): HasMany
    {
        return $this->hasMany(Antecedent::class, 'idDossier', 'idDossier');
    }

    public function actesMedical(): HasMany
    {
        return $this->hasMany(ActeMedical::class, 'idDossier', 'idDossier');
    }

    public function consultations(): HasMany
    {
        return $this->hasMany(Consultation::class, 'idDossier', 'idDossier');
    }

    public function references(): HasMany
    {
        return $this->hasMany(Reference::class, 'idDossier', 'idDossier');
    }

    public function documentsMedicaux(): HasMany
    {
        return $this->hasMany(DocumentMedical::class, 'idDossier', 'idDossier');
    }

    public function ordonnances(): HasMany
    {
        return $this->hasMany(Ordonnance::class, 'idDossier', 'idDossier');
    }

    public function gerantCreateur(): BelongsTo
    {
        return $this->belongsTo(Gerant::class, 'idGerantCreateur', 'idGerant');
    }
}
