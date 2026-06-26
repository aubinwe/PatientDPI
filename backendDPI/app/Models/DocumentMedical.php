<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class DocumentMedical extends Model
{
    use SoftDeletes;

    protected $table = 'documents_medicaux';

    protected $primaryKey = 'idDocument';

    protected $fillable = [
        'idDossier',
        'typeDocument',
        'nomFichier',
        'cheminFichier',
        'taille',
        'mimeType',
        'idUploader',
    ];

    public function dossierPatient(): BelongsTo
    {
        return $this->belongsTo(DossierPatient::class, 'idDossier', 'idDossier');
    }

    public function uploader(): BelongsTo
    {
        return $this->belongsTo(User::class, 'idUploader', 'idUser');
    }
}
