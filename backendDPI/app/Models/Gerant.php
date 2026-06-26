<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Gerant extends Model
{
    use HasFactory;

    protected $table = 'gerants';

    protected $primaryKey = 'idGerant';

    protected $fillable = [
        'idUser',
        'idService',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'idUser', 'idUser');
    }

    public function service(): BelongsTo
    {
        return $this->belongsTo(Service::class, 'idService', 'idService');
    }

    public function prescripteur(): HasOne
    {
        return $this->hasOne(Prescripteur::class, 'idGerant', 'idGerant');
    }
}
