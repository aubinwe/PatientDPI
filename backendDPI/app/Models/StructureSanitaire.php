<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class StructureSanitaire extends Model
{
    use HasFactory;

    protected $table = 'structure_sanitaires';

    protected $primaryKey = 'idSanitaire';

    protected $fillable = [
        'nomSanitaire',
        'typeStructure',
        'province',
        'region',
    ];

    public function services(): HasMany
    {
        return $this->hasMany(Service::class, 'idSanitaire', 'idSanitaire');
    }
}
