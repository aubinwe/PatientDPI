<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Prescripteur extends Model
{
    use HasFactory;

    protected $table = 'prescripteurs';

    protected $primaryKey = 'idPrescripteur';

    protected $fillable = [
        'idGerant',
        'specialite',
        'disponibilite',
    ];

    public function gerant(): BelongsTo
    {
        return $this->belongsTo(Gerant::class, 'idGerant', 'idGerant');
    }

    public function consultations(): HasMany
    {
        return $this->hasMany(Consultation::class, 'idPrescripteur', 'idPrescripteur');
    }

    public function actesMedical(): HasMany
    {
        return $this->hasMany(ActeMedical::class, 'idPrescripteur', 'idPrescripteur');
    }
}
