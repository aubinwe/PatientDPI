<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MiseEnObservation extends Model
{
    use HasFactory;

    protected $table = 'mise_en_observations';

    protected $primaryKey = 'idObservation';

    protected $fillable = [
        'idActe',
        'statutObservation',
        'dureeObservation',
        'signesVitaux',
        'evolution',
    ];

    public function acteMedical(): BelongsTo
    {
        return $this->belongsTo(ActeMedical::class, 'idActe', 'idActe');
    }
}
