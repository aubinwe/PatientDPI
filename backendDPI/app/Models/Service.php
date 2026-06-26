<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Service extends Model
{
    use HasFactory;

    protected $table = 'services';

    protected $primaryKey = 'idService';

    protected $fillable = [
        'nomService',
        'idSanitaire',
    ];

    public function structureSanitaire(): BelongsTo
    {
        return $this->belongsTo(StructureSanitaire::class, 'idSanitaire', 'idSanitaire');
    }

    public function gerants(): HasMany
    {
        return $this->hasMany(Gerant::class, 'idService', 'idService');
    }
}
