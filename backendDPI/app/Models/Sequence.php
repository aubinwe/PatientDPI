<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Sequence extends Model
{
    protected $table = 'sequences';

    protected $primaryKey = 'prefixe';

    public $incrementing = false;

    protected $keyType = 'string';

    public $timestamps = false;

    protected $fillable = [
        'prefixe',
        'annee',
        'valeur',
    ];

    protected $casts = [
        'annee' => 'integer',
        'valeur' => 'integer',
    ];

    public static function prochain(string $prefixe): string
    {
        $annee = now()->year;

        $sequence = static::where('prefixe', $prefixe)
            ->where('annee', $annee)
            ->lockForUpdate()
            ->first();

        if ($sequence === null) {
            $sequence = static::create([
                'prefixe' => $prefixe,
                'annee' => $annee,
                'valeur' => 1,
            ]);
        } else {
            $sequence->increment('valeur');
        }

        return sprintf('%s-%d-%05d', $prefixe, $annee, $sequence->valeur);
    }
}
