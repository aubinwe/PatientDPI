<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\Antecedent;

class AntecedentService
{
    /**
     * Créer un antécédent automatiquement si aucun doublon n'existe.
     *
     * Vérifie l'existence d'un antécédent similaire (même type + description
     * identique ou contenu dans un antécédent existant) pour le même dossier.
     *
     * @return Antecedent|null L'antécédent créé ou null si doublon
     */
    public function creerSiAbsent(
        int $idDossier,
        string $typeAntecedent,
        string $description,
        ?int $idPrescripteur = null,
        ?string $dateDeclaration = null,
    ): ?Antecedent {
        $description = trim($description);

        if ($description === '') {
            return null;
        }

        if ($this->existeDoublon($idDossier, $typeAntecedent, $description)) {
            return null;
        }

        return Antecedent::query()->create([
            'idDossier' => $idDossier,
            'idPrescripteur' => $idPrescripteur,
            'typeAntecedent' => $typeAntecedent,
            'description' => $description,
            'dateDeclaration' => $dateDeclaration ?? now(),
        ]);
    }

    /**
     * Vérifie si un antécédent similaire existe déjà pour le dossier.
     *
     * Considère comme doublon :
     * - Même type + description identique (insensible à la casse)
     * - Même type + la nouvelle description est contenue dans une existante
     * - Même type + une description existante est contenue dans la nouvelle
     */
    public function existeDoublon(int $idDossier, string $typeAntecedent, string $description): bool
    {
        $existing = Antecedent::query()
            ->where('idDossier', $idDossier)
            ->where('typeAntecedent', $typeAntecedent)
            ->get();

        $normalizedNew = $this->normaliser($description);

        foreach ($existing as $antecedent) {
            $normalizedExisting = $this->normaliser($antecedent->description);

            if ($normalizedExisting === $normalizedNew) {
                return true;
            }

            if (str_contains($normalizedExisting, $normalizedNew)
                || str_contains($normalizedNew, $normalizedExisting)) {
                return true;
            }
        }

        return false;
    }

    /**
     * Normalise une description pour la comparaison.
     */
    private function normaliser(string $texte): string
    {
        $texte = mb_strtolower($texte, 'UTF-8');
        $texte = preg_replace('/\s+/', ' ', $texte);

        return trim($texte);
    }
}
