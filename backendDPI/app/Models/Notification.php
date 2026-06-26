<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Notification extends Model
{
    protected $table = 'notifications';

    protected $primaryKey = 'idNotification';

    public $timestamps = false;

    protected $fillable = [
        'idUser',
        'type',
        'titre',
        'message',
        'lu',
        'data',
    ];

    protected $casts = [
        'lu' => 'boolean',
        'data' => 'array',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'idUser', 'idUser');
    }
}
