<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Admission extends Model
{
    protected $table = 'admissions';

    protected $primaryKey = 'idAdmission';

    protected $fillable = [
        'idPatient',
        'idService',
        'idGerant',
        'idReference',
        'dateAdmission',
        'heure',
        'modeAdmission',
        'statut',
        'numeroAdmission',
    ];

    protected $casts = [
        'dateAdmission' => 'date',
    ];

    public function patient(): BelongsTo
    {
        return $this->belongsTo(Patient::class, 'idPatient', 'idPatient');
    }

    public function service(): BelongsTo
    {
        return $this->belongsTo(Service::class, 'idService', 'idService');
    }

    public function gerant(): BelongsTo
    {
        return $this->belongsTo(Gerant::class, 'idGerant', 'idGerant');
    }

    public function reference(): BelongsTo
    {
        return $this->belongsTo(Reference::class, 'idReference', 'idReference');
    }
}
