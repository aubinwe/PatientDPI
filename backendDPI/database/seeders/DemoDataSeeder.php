<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Models\ActeMedical;
use App\Models\Administrateur;
use App\Models\Antecedent;
use App\Models\Consultation;
use App\Models\Gerant;
use App\Models\Hospitalisation;
use App\Models\MiseEnObservation;
use App\Models\Patient;
use App\Models\Prescripteur;
use App\Models\Reference;
use App\Models\Service;
use App\Models\StructureSanitaire;
use App\Models\User;
use App\Services\DossierService;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class DemoDataSeeder extends Seeder
{
    private DossierService $dossierService;

    public function __construct()
    {
        $this->dossierService = app(DossierService::class);
    }

    public function run(): void
    {
        // ─── 1. Structures sanitaires (Burkina Faso) ─────────────────────
        $csps = StructureSanitaire::create([
            'nomSanitaire' => 'CSPS de Wemtenga',
            'typeStructure' => 'CSPS',
            'province' => 'Kadiogo',
            'region' => 'Centre',
            'adresse' => 'Secteur 24, Ouagadougou',
            'telephone' => '25300101',
            'email' => 'csps.wemtenga@sante.bf',
        ]);

        $cma = StructureSanitaire::create([
            'nomSanitaire' => 'CMA de Baskuy',
            'typeStructure' => 'CMA',
            'province' => 'Kadiogo',
            'region' => 'Centre',
            'adresse' => 'Avenue Bassawarga, Ouagadougou',
            'telephone' => '25320102',
            'email' => 'cma.baskuy@sante.bf',
        ]);

        $chu = StructureSanitaire::create([
            'nomSanitaire' => 'CHU Yalgado Ouédraogo',
            'typeStructure' => 'CHU',
            'province' => 'Kadiogo',
            'region' => 'Centre',
            'adresse' => 'Avenue de l\'Indépendance, Ouagadougou',
            'telephone' => '25330103',
            'email' => 'contact@chu-yalgado.bf',
        ]);

        $chr = StructureSanitaire::create([
            'nomSanitaire' => 'CHR de Koudougou',
            'typeStructure' => 'CHR',
            'province' => 'Boulkiemdé',
            'region' => 'Centre-Ouest',
            'adresse' => 'Koudougou',
            'telephone' => '25400104',
            'email' => 'chr.koudougou@sante.bf',
        ]);

        // ─── 2. Services par structure ───────────────────────────────────
        $medecineGenerale = Service::create(['nomService' => 'Médecine Générale', 'idSanitaire' => $cma->idSanitaire]);
        $pediatrie = Service::create(['nomService' => 'Pédiatrie', 'idSanitaire' => $cma->idSanitaire]);
        $maternite = Service::create(['nomService' => 'Maternité', 'idSanitaire' => $cma->idSanitaire]);

        Service::create(['nomService' => 'Urgences', 'idSanitaire' => $chu->idSanitaire]);
        Service::create(['nomService' => 'Chirurgie Générale', 'idSanitaire' => $chu->idSanitaire]);
        Service::create(['nomService' => 'Cardiologie', 'idSanitaire' => $chu->idSanitaire]);

        Service::create(['nomService' => 'Soins Primaires', 'idSanitaire' => $csps->idSanitaire]);
        Service::create(['nomService' => 'Santé Maternelle et Infantile', 'idSanitaire' => $csps->idSanitaire]);

        Service::create(['nomService' => 'Soins spécialisés', 'idSanitaire' => $chr->idSanitaire]);
        Service::create(['nomService' => 'Thérapie', 'idSanitaire' => $chr->idSanitaire]);
        // ─── 3. Utilisateurs ────────────────────────────────────────────
        $adminUser = User::create([
            'nom' => 'OUEDRAOGO', 'prenom' => 'Abdoulaye', 'sexe' => 'M',
            'telephone' => '70000000', 'email' => 'admin@sante.bf',
            'password' => bcrypt('Admin@2025'), 'role' => 'administrateur', 'statut' => 'actif',
        ]);
        Administrateur::create(['idUser' => $adminUser->idUser]);

        $gerantUser = User::create([
            'nom' => 'KABORE', 'prenom' => 'Mariam', 'sexe' => 'F',
            'telephone' => '71000001', 'email' => 'gerant@sante.bf',
            'password' => bcrypt('Gerant@2025'), 'role' => 'gerant', 'statut' => 'actif',
        ]);
        $gerant = Gerant::create(['idUser' => $gerantUser->idUser, 'idService' => $medecineGenerale->idService]);

        // ─── 3b. Un prescripteur par service ────────────────────────────────
        $allServices = Service::all();
        $specialites = [
            'Médecine Générale' => 'Médecine Générale',
            'Pédiatrie' => 'Pédiatrie',
            'Maternité' => 'Gynécologie-Obstétrique',
            'Urgences' => 'Médecine d\'Urgence',
            'Chirurgie Générale' => 'Chirurgie Générale',
            'Cardiologie' => 'Cardiologie',
            'Soins Primaires' => 'Médecine Générale',
            'Santé Maternelle et Infantile' => 'Gynécologie-Obstétrique',
        ];

        $prescripteurUsers = [];
        $prescripteurIndex = 0;
        foreach ($allServices as $service) {
            $specialite = $specialites[$service->nomService] ?? 'Médecine Générale';
            $prescUser = User::create([
                'nom' => ['ZOUNGRANA', 'COMPAORÉ', 'TRAORÉ', 'DIALLO', 'OUEDRAOGO', 'KABORÉ', 'SANKARA', 'BARRY', 'ILBOUDO'][$prescripteurIndex] ?? 'USER'.$prescripteurIndex,
                'prenom' => ['Ahmed', 'Fatima', 'Ibrahim', 'Awa', 'Moussa', 'Rasmata', 'Adama', 'Rokia', 'Benoît'][$prescripteurIndex] ?? 'Prenom'.$prescripteurIndex,
                'sexe' => $prescripteurIndex % 2 === 0 ? 'M' : 'F',
                'telephone' => '7200000'.($prescripteurIndex + 2),
                'email' => 'prescripteur.'.Str::slug($service->nomService, '-').'@sante.bf',
                'password' => bcrypt('Presc@2025'),
                'role' => 'prescripteur',
                'statut' => 'actif',
            ]);
            $prescGerant = Gerant::create([
                'idUser' => $prescUser->idUser,
                'idService' => $service->idService,
            ]);
            Prescripteur::create(['idGerant' => $prescGerant->idGerant, 'specialite' => $specialite]);
            $prescripteurUsers[] = $prescUser;
            $prescripteurIndex++;
        }
        $prescripteur = $prescripteurUsers[0]->prescripteur;

        // ─── 4. Patients burkinabè ───────────────────────────────────────
        $patientsData = [
            ['nom' => 'SAWADOGO', 'prenom' => 'Fatoumata', 'sexe' => 'F', 'telephone' => '70123456', 'email' => 'fatou.sawadogo@email.bf', 'dateNaissance' => '1990-05-15', 'lieuNaissance' => 'Ouagadougou', 'groupeSanguin' => 'O+', 'nomPere' => 'Sawadogo Issa', 'prenomMere' => 'Kaboré Aminata'],
            ['nom' => 'TRAORE', 'prenom' => 'Mamadou', 'sexe' => 'M', 'telephone' => '70234567', 'email' => 'mamadou.traore@email.bf', 'dateNaissance' => '1985-11-03', 'lieuNaissance' => 'Bobo-Dioulasso', 'groupeSanguin' => 'A+', 'nomPere' => 'Traoré Salif', 'prenomMere' => 'Diallo Mariam'],
            ['nom' => 'OUATTARA', 'prenom' => 'Aminata', 'sexe' => 'F', 'telephone' => '70345678', 'email' => 'aminata.ouattara@email.bf', 'dateNaissance' => '1995-08-22', 'lieuNaissance' => 'Koudougou', 'groupeSanguin' => 'B+', 'nomPere' => 'Ouattara Moussa', 'prenomMere' => 'Zongo Adjaratou'],
            ['nom' => 'DIALLO', 'prenom' => 'Boubacar', 'sexe' => 'M', 'telephone' => '70456789', 'email' => 'boubacar.diallo@email.bf', 'dateNaissance' => '1978-02-10', 'lieuNaissance' => 'Ouahigouya', 'groupeSanguin' => 'AB+', 'nomPere' => 'Diallo Oumar', 'prenomMere' => 'Barry Aissata'],
            ['nom' => 'ZONGO', 'prenom' => 'Rosine', 'sexe' => 'F', 'telephone' => '70567890', 'email' => 'rosine.zongo@email.bf', 'dateNaissance' => '2000-07-30', 'lieuNaissance' => 'Banfora', 'groupeSanguin' => 'O-', 'nomPere' => 'Zongo Alassane', 'prenomMere' => 'Ouedraogo Juliette'],
            ['nom' => 'BAYALA', 'prenom' => 'Adama', 'sexe' => 'M', 'telephone' => '70678901', 'email' => 'adama.bayala@email.bf', 'dateNaissance' => '2002-12-18', 'lieuNaissance' => 'Tenkodogo', 'groupeSanguin' => 'A+', 'nomPere' => 'Bayala Hamidou', 'prenomMere' => 'Sawadogo Ramata'],
            ['nom' => 'SANKARA', 'prenom' => 'Habibou', 'sexe' => 'F', 'telephone' => '70789012', 'email' => 'habibou.sankara@email.bf', 'dateNaissance' => '1988-04-05', 'lieuNaissance' => 'Kaya', 'groupeSanguin' => 'B-', 'nomPere' => 'Sankara Adama', 'prenomMere' => 'Compaoré Odette'],
            ['nom' => 'COMPAORE', 'prenom' => 'Souleymane', 'sexe' => 'M', 'telephone' => '70890123', 'email' => 'souleymane.compaore@email.bf', 'dateNaissance' => '1992-09-14', 'lieuNaissance' => 'Ouagadougou', 'groupeSanguin' => 'O+'],
            ['nom' => 'BARRY', 'prenom' => 'Aïchatou', 'sexe' => 'F', 'telephone' => '70901234', 'email' => 'aichatou.barry@email.bf', 'dateNaissance' => '1998-06-25', 'lieuNaissance' => 'Dori', 'groupeSanguin' => 'A+', 'nomPere' => 'Barry Hamza', 'prenomMere' => 'Dicko Rabiata'],
            ['nom' => 'TIENDREBEOGO', 'prenom' => 'Roland', 'sexe' => 'M', 'telephone' => '70987654', 'email' => 'roland.tiendrebeogo@email.bf', 'dateNaissance' => '2005-01-08', 'lieuNaissance' => 'Ouagadougou', 'groupeSanguin' => 'AB+', 'nomPere' => 'Tiendrebeogo Benoît', 'prenomMere' => 'Ilboudo Brigitte'],
        ];

        $dossierIds = [];
        foreach ($patientsData as $pData) {
            $user = User::create([
                'nom' => $pData['nom'], 'prenom' => $pData['prenom'], 'sexe' => $pData['sexe'],
                'telephone' => $pData['telephone'], 'email' => $pData['email'],
                'password' => bcrypt('Patient@2025'), 'role' => 'patient', 'statut' => 'actif',
            ]);

            $patient = Patient::create([
                'idUser' => $user->idUser,
                'dateNaissance' => $pData['dateNaissance'],
                'lieuNaissance' => $pData['lieuNaissance'],
                'groupeSanguin' => $pData['groupeSanguin'] ?? null,
                'nomPere' => $pData['nomPere'] ?? null,
                'prenomMere' => $pData['prenomMere'] ?? null,
                'nomMere' => ($pData['prenomMere'] ?? null) !== null ? explode(' ', $pData['prenomMere'])[0] : null,
                'prenomPere' => ($pData['nomPere'] ?? null) !== null ? explode(' ', $pData['nomPere'])[0] : null,
            ]);

            $dossier = $this->dossierService->creerDossier($patient->idPatient);
            $dossierIds[] = $dossier->idDossier;
        }

        // ─── 5. Consultations (indépendantes des actes_medicals) ─────────
        $symptomesListe = ['Fièvre et céphalées', 'Douleurs abdominales', 'Toux persistante', 'Lombalgies', 'Hypertension artérielle'];
        $diagnosticsListe = ['Paludisme simple', 'Infection urinaire', 'Bronchite aiguë', 'Lombalgie mécanique', 'HTA essentielle'];

        for ($i = 0; $i < 5; $i++) {
            Consultation::create([
                'idDossier' => $dossierIds[$i],
                'idPrescripteur' => $prescripteur->idPrescripteur,
                'symptome' => $symptomesListe[$i],
                'diagnostic' => $diagnosticsListe[$i],
                'dateConsultation' => now()->subDays(15 - $i),
            ]);
        }

        // ─── 6. Hospitalisations (via actes_medicals) ────────────────────
        $hospiActe1 = ActeMedical::create([
            'idDossier' => $dossierIds[2], 'idPrescripteur' => $prescripteur->idPrescripteur,
            'type_acte' => 'hospitalisation', 'dateDebut' => now()->subDays(10),
            'motif' => 'Paludisme grave avec anémie',
        ]);
        Hospitalisation::create([
            'idActe' => $hospiActe1->idActe,
            'chambre' => 'A-104', 'lit' => '02',
            'statutHospi' => 'en_cours',
            'dateEntreePrevue' => now()->subDays(10),
            'modeEntree' => 'urgence',
        ]);

        $hospiActe2 = ActeMedical::create([
            'idDossier' => $dossierIds[4], 'idPrescripteur' => $prescripteur->idPrescripteur,
            'type_acte' => 'hospitalisation', 'dateDebut' => now()->subDays(5),
            'motif' => 'Suivi post-opératoire',
        ]);
        Hospitalisation::create([
            'idActe' => $hospiActe2->idActe,
            'chambre' => 'B-201', 'lit' => '05',
            'statutHospi' => 'en_cours',
            'dateEntreePrevue' => now()->subDays(5),
            'modeEntree' => 'programmee',
        ]);

        // ─── 7. Mises en observation (via actes_medicals) ────────────────
        $obsActe1 = ActeMedical::create([
            'idDossier' => $dossierIds[1], 'idPrescripteur' => $prescripteur->idPrescripteur,
            'type_acte' => 'observation', 'dateDebut' => now()->subDays(3),
            'motif' => 'Suspicion de méningite',
        ]);
        MiseEnObservation::create([
            'idActe' => $obsActe1->idActe,
            'dureeObservation' => 48,
            'statutObservation' => 'en_cours',
        ]);

        $obsActe2 = ActeMedical::create([
            'idDossier' => $dossierIds[5], 'idPrescripteur' => $prescripteur->idPrescripteur,
            'type_acte' => 'observation', 'dateDebut' => now()->subDays(7),
            'motif' => 'Intoxication alimentaire',
        ]);
        MiseEnObservation::create([
            'idActe' => $obsActe2->idActe,
            'dureeObservation' => 24,
            'statutObservation' => 'terminee',
        ]);

        // ─── 8. Références ──────────────────────────────────────────────
        // Récupérer la première consultation pour lier la référence
        $firstConsultation = Consultation::first();
        if ($firstConsultation !== null) {
            $refActe = ActeMedical::create([
                'idDossier' => $dossierIds[0], 'idPrescripteur' => $prescripteur->idPrescripteur,
                'type_acte' => 'reference', 'dateDebut' => now()->subDays(4),
                'motif' => 'Référé pour avis spécialisé',
            ]);
            Reference::create([
                'idConsultation' => $firstConsultation->idConsultation,
                'idDossier' => $dossierIds[0],
                'idPrescripteur' => $prescripteur->idPrescripteur,
                'structureDepart' => $cma->nomSanitaire,
                'structureDestination' => $chu->nomSanitaire,
                'niveauUrgence' => 'urgent',
                'statut' => 'en_attente',
                'descriptionRef' => 'Patient référé pour prise en charge cardiologique spécialisée au CHU Yalgado',
            ]);
        }

        // ─── 9. Antécédents pour quelques patients ──────────────────────
        $antecedentsData = [
            ['idDossier' => $dossierIds[0], 'typeAntecedent' => 'medical', 'description' => 'Drépanocytose homozygote SS', 'dateDeclaration' => now()->subYears(5)],
            ['idDossier' => $dossierIds[0], 'typeAntecedent' => 'chirurgical', 'description' => 'Appendicectomie réalisée en 2020', 'dateDeclaration' => now()->subYears(4)],
            ['idDossier' => $dossierIds[2], 'typeAntecedent' => 'medical', 'description' => 'Paludisme à répétition : 3 épisodes en 2024', 'dateDeclaration' => now()->subMonths(6)],
            ['idDossier' => $dossierIds[3], 'typeAntecedent' => 'medical', 'description' => 'Diabète de type 2 diagnostiqué en 2022, sous Metformine', 'dateDeclaration' => now()->subYears(2)],
            ['idDossier' => $dossierIds[7], 'typeAntecedent' => 'medical', 'description' => 'Hypertension artérielle essentielle', 'dateDeclaration' => now()->subYears(3)],
        ];

        foreach ($antecedentsData as $ant) {
            Antecedent::create($ant);
        }

        $this->command->info('✅ Données de démonstration insérées avec succès !');
        $this->command->warn('   ─────────────────────────────────────────────────────');
        $this->command->warn('   Admin        : admin@sante.bf / Admin@2025');
        $this->command->warn('   Gérant       : gerant@sante.bf / Gerant@2025');
        $this->command->warn('   Prescripteur : prescripteur.{slug-service}@sante.bf / Presc@2025');
        $this->command->warn('                 ex: prescripteur.medecine-generale@sante.bf');
        $this->command->warn('   Patients     : 10 patients (mdp: Patient@2025)');
        $this->command->warn('   ─────────────────────────────────────────────────────');
    }
}
