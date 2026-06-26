<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\Relations\HasOneThrough;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Tymon\JWTAuth\Contracts\JWTSubject;

class User extends Authenticatable implements JWTSubject
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable, SoftDeletes;

    protected $table = 'users';

    protected $primaryKey = 'idUser';

    public $incrementing = true;

    protected $keyType = 'int';

    protected $fillable = [
        'nom',
        'prenom',
        'sexe',
        'telephone',
        'email',
        'password',
        'role',
        'statut',
        'derniere_connexion',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    public function getJWTIdentifier(): mixed
    {
        return $this->getKey();
    }

    public function getJWTCustomClaims(): array
    {
        $claims = [
            'role' => $this->role,
            'nom' => $this->nom,
            'prenom' => $this->prenom,
        ];

        if ($this->relationLoaded('gerant') && $this->gerant !== null) {
            $claims['idSanitaire'] = $this->gerant->service?->idSanitaire;
            $claims['idService'] = $this->gerant->idService;
        }

        return $claims;
    }

    public function patient(): HasOne
    {
        return $this->hasOne(Patient::class, 'idUser', 'idUser');
    }

    public function gerant(): HasOne
    {
        return $this->hasOne(Gerant::class, 'idUser', 'idUser');
    }

    public function administrateur(): HasOne
    {
        return $this->hasOne(Administrateur::class, 'idUser', 'idUser');
    }

    public function prescripteur(): HasOneThrough
    {
        return $this->hasOneThrough(
            Prescripteur::class,
            Gerant::class,
            'idUser',
            'idGerant',
            'idUser',
            'idGerant'
        );
    }
}
