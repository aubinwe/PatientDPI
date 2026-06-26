<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Patient extends Model
{
    use HasFactory;

    protected $table = 'patients';

    protected $primaryKey = 'idPatient';

    protected $fillable = [
        'idUser',
        'lieuNaissance',
        'dateNaissance',
        'groupeSanguin',
        'nomMere',
        'prenomMere',
        'nomPere',
        'prenomPere',
        'nomPersonnePrevenir',
        'prenomPersonnePrevenir',
        'contactPrevenir',
        'relationPrevenir',
    ];

    protected $casts = [
        'dateNaissance' => 'date',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'idUser', 'idUser');
    }

    public function dossierPatient(): HasOne
    {
        return $this->hasOne(DossierPatient::class, 'idPatient', 'idPatient');
    }
}
