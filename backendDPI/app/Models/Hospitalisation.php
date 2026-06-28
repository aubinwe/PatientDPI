<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Hospitalisation extends Model
{
    use HasFactory;

    protected $table = 'hospitalisations';

    protected $primaryKey = 'idHospitalisation';

    protected $fillable = [
        'idActe',
        'dateAdmission',
        'typeAdmission',
        'statutHospi',
        'chambre',
        'lit',
        'modeEntree',
        'dateEntreePrevue',
        'dateSortiePrevue',
        'dateSortieReelle',
        'modeSortie',
    ];

    protected $casts = [
        'dateAdmission' => 'datetime',
    ];

    public function acteMedical(): BelongsTo
    {
        return $this->belongsTo(ActeMedical::class, 'idActe', 'idActe');
    }
}
