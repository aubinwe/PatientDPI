<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\Consultation;
use App\Models\Reference;
use Carbon\Carbon;

class ReferenceService
{
    public function creerReference(array $data): Reference
    {
        $consultation = Consultation::query()->findOrFail($data['idConsultation']);

        $data['idDossier'] = $consultation->idDossier;
        $data['type'] = $data['type'] ?? 'reference';
        $data['statut'] = 'en_attente';
        $data['numeroReference'] = $this->genererNumeroReference();

        return Reference::query()->create($data);
    }

    public function creerContreReference(array $data): Reference
    {
        $reference = Reference::query()->findOrFail($data['idReference']);

        if ($reference->statut !== 'acceptee') {
            throw new \RuntimeException('La contre-reference nécessite une référence acceptée.');
        }

        $prescripteur = auth()->user()->prescripteur;
        $structureDepart = $prescripteur?->gerant?->service?->structureSanitaire?->nomSanitaire ?? 'Inconnue';

        $data['idConsultation'] = $reference->idConsultation;
        $data['idDossier'] = $reference->idDossier;
        $data['idPrescripteur'] = $prescripteur->idPrescripteur ?? $reference->idPrescripteur;
        $data['type'] = 'contre_reference';
        $data['statut'] = 'en_attente';
        $data['structureDepart'] = $structureDepart;
        $data['numeroReference'] = $this->genererNumeroContreReference();

        return Reference::query()->create($data);
    }

    public function traiterReference(Reference $reference, string $statut, ?string $motif = null): Reference
    {
        if (! in_array($statut, ['acceptee', 'refusee'], true)) {
            throw new \InvalidArgumentException('Le statut doit être "acceptee" ou "refusee".');
        }

        if ($statut === 'refusee' && ($motif === null || trim($motif) === '')) {
            throw new \InvalidArgumentException('Un motif est requis pour refuser une référence.');
        }

        $reference->update([
            'statut' => $statut,
            'motifRefus' => $motif,
        ]);

        return $reference->fresh();
    }

    public function genererNumeroReference(): string
    {
        $annee = Carbon::now()->format('Y');
        $last = Reference::query()
            ->where('type', 'reference')
            ->whereYear('created_at', $annee)
            ->count();

        return sprintf('REF-%s-%05d', $annee, $last + 1);
    }

    public function genererNumeroContreReference(): string
    {
        $annee = Carbon::now()->format('Y');
        $last = Reference::query()
            ->where('type', 'contre_reference')
            ->whereYear('created_at', $annee)
            ->count();

        return sprintf('CRF-%s-%05d', $annee, $last + 1);
    }
}
