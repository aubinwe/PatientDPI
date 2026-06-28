<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Models\Gerant;
use App\Models\Prescripteur;
use App\Models\Service;
use App\Models\StructureSanitaire;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;

class HierarchySeeder extends Seeder
{
    public function run(): void
    {
        $structures = StructureSanitaire::all();
        if ($structures->isEmpty()) {
            $this->command->error('Aucune structure trouvée. Lancez d\'abord DemoDataSeeder.');

            return;
        }

        $this->command->info('--- HierarchySeeder : Ajout des rôles hiérarchiques ---');

        foreach ($structures as $structure) {
            $this->command->info("Structure : {$structure->nomSanitaire} ({$structure->typeStructure})");

            $services = Service::where('idSanitaire', $structure->idSanitaire)->get();
            if ($services->isEmpty()) {
                $this->command->warn('  Aucun service trouvé. Ajout de services par défaut...');
                $services = $this->createDefaultServices($structure);
            }

            // Vérifier si un gerant avec role=gerant existe pour cette structure
            $existingGerant = Gerant::whereHas('user', function ($q) {
                $q->where('role', 'gerant');
            })->whereHas('service', function ($q) use ($structure) {
                $q->where('idSanitaire', $structure->idSanitaire);
            })->first();

            if (! $existingGerant) {
                $gerantService = $services->first();
                $gerantUser = User::create([
                    'nom' => strtoupper('Gérant '.$structure->typeStructure),
                    'prenom' => $structure->nomSanitaire,
                    'sexe' => 'M',
                    'telephone' => '73000'.str_pad((string) $structure->idSanitaire, 2, '0', STR_PAD_LEFT),
                    'email' => 'gerant.'.Str::slug($structure->nomSanitaire, '-').'@sante.bf',
                    'password' => bcrypt('Gerant@2025'),
                    'role' => 'gerant',
                    'statut' => 'actif',
                ]);
                $gerant = Gerant::create([
                    'idUser' => $gerantUser->idUser,
                    'idService' => $gerantService->idService,
                ]);
                $this->command->info("  + Gérant créé : {$gerantUser->email} / Gerant@2025 (service: {$gerantService->nomService})");
            } else {
                $this->command->info("  ✓ Gérant existant : {$existingGerant->user->email}");
            }

            // Vérifier les prescripteurs par service
            foreach ($services as $service) {
                $existingPresc = Prescripteur::whereHas('gerant', function ($q) use ($service) {
                    $q->where('idService', $service->idService);
                })->first();

                if (! $existingPresc) {
                    $specialite = match ($service->nomService) {
                        'Maternité', 'Santé Maternelle et Infantile' => 'Gynécologie-Obstétrique',
                        'Cardiologie' => 'Cardiologie',
                        'Pédiatrie' => 'Pédiatrie',
                        'Urgences' => 'Médecine d\'Urgence',
                        'Chirurgie Générale' => 'Chirurgie Générale',
                        default => 'Médecine Générale',
                    };

                    $slug = Str::slug($service->nomService, '-');
                    $prescUser = User::create([
                        'nom' => strtoupper($structure->typeStructure),
                        'prenom' => $service->nomService,
                        'sexe' => 'M',
                        'telephone' => '73100'.str_pad((string) $service->idService, 2, '0', STR_PAD_LEFT),
                        'email' => "presc.{$slug}@{$structure->typeStructure}.sante.bf",
                        'password' => bcrypt('Presc@2025'),
                        'role' => 'prescripteur',
                        'statut' => 'actif',
                    ]);
                    $prescGerant = Gerant::create([
                        'idUser' => $prescUser->idUser,
                        'idService' => $service->idService,
                    ]);
                    Prescripteur::create([
                        'idGerant' => $prescGerant->idGerant,
                        'specialite' => $specialite,
                    ]);
                    $this->command->info("  + Prescripteur créé : {$prescUser->email} / Presc@2025 ({$specialite})");
                } else {
                    $userName = $existingPresc->gerant?->user?->email ?? 'inconnu';
                    $this->command->info("  ✓ Prescripteur existant pour {$service->nomService} : {$userName}");
                }
            }
        }

        $this->command->info('');
        $this->command->info('✅ Hiérarchie complète !');
        $this->command->warn('Rappel des accès :');
        $this->command->warn('  Gérant CSPS  : gerant.csps-de-wemtenga@sante.bf / Gerant@2025');
        $this->command->warn('  Gérant CMA   : gerant@sante.bf / Gerant@2025');
        $this->command->warn('  Gérant CHR   : gerant.chr-de-koudougou@sante.bf / Gerant@2025');
        $this->command->warn('  Gérant CHU   : gerant.chu-yalgado-uedraogo@sante.bf / Gerant@2025');
        $this->command->warn('  Prescripteur : presc.{slug-service}@{type}.sante.bf / Presc@2025');
    }

    private function createDefaultServices(StructureSanitaire $structure): Collection
    {
        $serviceNames = match ($structure->typeStructure) {
            'CSPS' => ['Soins Primaires', 'Santé Maternelle et Infantile'],
            'CMA' => ['Médecine Générale', 'Pédiatrie', 'Maternité'],
            'CHR' => ['Médecine Interne', 'Chirurgie', 'Maternité', 'Pédiatrie'],
            'CHU' => ['Urgences', 'Chirurgie Générale', 'Cardiologie', 'Médecine Interne', 'Maternité', 'Pédiatrie'],
            default => ['Médecine Générale'],
        };

        $services = collect();
        foreach ($serviceNames as $name) {
            $services->push(Service::create([
                'nomService' => $name,
                'idSanitaire' => $structure->idSanitaire,
            ]));
        }

        $this->command->warn('    Services créés : '.$services->pluck('nomService')->implode(', '));

        return $services;
    }
}
