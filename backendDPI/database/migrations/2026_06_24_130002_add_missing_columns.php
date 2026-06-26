<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // === USERS ===
        Schema::table('users', function (Blueprint $table): void {
            if (! Schema::hasColumn('users', 'statut')) {
                $table->enum('statut', ['actif', 'inactif', 'suspendu'])->default('actif')->after('role');
            }
            if (! Schema::hasColumn('users', 'derniere_connexion')) {
                $table->timestamp('derniere_connexion')->nullable()->after('statut');
            }
        });

        // === PATIENTS ===
        Schema::table('patients', function (Blueprint $table): void {
            if (! Schema::hasColumn('patients', 'groupeSanguin')) {
                $table->string('groupeSanguin', 5)->nullable()->after('dateNaissance');
            }
            if (! Schema::hasColumn('patients', 'relationPrevenir')) {
                $table->string('relationPrevenir', 50)->nullable()->after('contactPrevenir');
            }
        });

        // === STRUCTURES SANITAIRES ===
        Schema::table('structure_sanitaires', function (Blueprint $table): void {
            if (! Schema::hasColumn('structure_sanitaires', 'adresse')) {
                $table->string('adresse', 255)->nullable()->after('region');
            }
            if (! Schema::hasColumn('structure_sanitaires', 'telephone')) {
                $table->string('telephone', 20)->nullable()->after('adresse');
            }
            if (! Schema::hasColumn('structure_sanitaires', 'email')) {
                $table->string('email', 100)->nullable()->after('telephone');
            }
            if (! Schema::hasColumn('structure_sanitaires', 'statut')) {
                $table->enum('statut', ['actif', 'inactif'])->default('actif')->after('email');
            }
        });

        // === SERVICES ===
        Schema::table('services', function (Blueprint $table): void {
            if (! Schema::hasColumn('services', 'description')) {
                $table->text('description')->nullable()->after('nomService');
            }
            if (! Schema::hasColumn('services', 'chef_service')) {
                $table->unsignedBigInteger('chef_service')->nullable()->after('description');
            }
            if (! Schema::hasColumn('services', 'statut')) {
                $table->enum('statut', ['actif', 'inactif'])->default('actif')->after('chef_service');
            }
            if (! Schema::hasColumn('services', 'nombreLits')) {
                $table->integer('nombreLits')->default(0)->after('statut');
            }
        });

        // === GERANTS ===
        Schema::table('gerants', function (Blueprint $table): void {
            if (! Schema::hasColumn('gerants', 'matricule')) {
                $table->string('matricule', 30)->unique()->nullable()->after('idService');
            }
        });

        // === PRESCRIPTEURS ===
        Schema::table('prescripteurs', function (Blueprint $table): void {
            if (! Schema::hasColumn('prescripteurs', 'numeroOrdre')) {
                $table->string('numeroOrdre', 30)->unique()->nullable()->after('specialite');
            }
        });

        // === DOSSIER PATIENTS ===
        Schema::table('dossier_patients', function (Blueprint $table): void {
            if (! Schema::hasColumn('dossier_patients', 'idGerantCreateur')) {
                $table->unsignedBigInteger('idGerantCreateur')->nullable()->after('numeroDossier');
            }
            if (! Schema::hasColumn('dossier_patients', 'statut')) {
                $table->enum('statut', ['actif', 'archive'])->default('actif')->after('idGerantCreateur');
            }
            if (! Schema::hasColumn('dossier_patients', 'deleted_at')) {
                $table->softDeletes()->after('updated_at');
            }
        });

        // === ANTECEDENTS ===
        Schema::table('antecedents', function (Blueprint $table): void {
            if (! Schema::hasColumn('antecedents', 'idPrescripteur')) {
                $table->unsignedBigInteger('idPrescripteur')->nullable()->after('idDossier');
            }
            if (! Schema::hasColumn('antecedents', 'deleted_at')) {
                $table->softDeletes()->after('updated_at');
            }
        });

        // === ACTES MEDICAUX ===
        Schema::table('actes_medicals', function (Blueprint $table): void {
            if (! Schema::hasColumn('actes_medicals', 'statut')) {
                $table->enum('statut', ['en_cours', 'termine', 'annule'])->default('en_cours')->after('type_acte');
            }
            if (! Schema::hasColumn('actes_medicals', 'deleted_at')) {
                $table->softDeletes()->after('updated_at');
            }
        });

        // === CONSULTATIONS ===
        Schema::table('consultations', function (Blueprint $table): void {
            if (! Schema::hasColumn('consultations', 'anamnese')) {
                $table->text('anamnese')->nullable()->after('symptome');
            }
            if (! Schema::hasColumn('consultations', 'examenClinique')) {
                $table->text('examenClinique')->nullable()->after('anamnese');
            }
            if (! Schema::hasColumn('consultations', 'typeConsultation')) {
                $table->string('typeConsultation', 50)->nullable()->after('examenClinique');
            }
            if (! Schema::hasColumn('consultations', 'poids')) {
                $table->decimal('poids', 5, 1)->nullable()->after('typeConsultation');
            }
            if (! Schema::hasColumn('consultations', 'taille')) {
                $table->decimal('taille', 5, 1)->nullable()->after('poids');
            }
            if (! Schema::hasColumn('consultations', 'tensionArterielle')) {
                $table->string('tensionArterielle', 10)->nullable()->after('taille');
            }
            if (! Schema::hasColumn('consultations', 'temperature')) {
                $table->decimal('temperature', 4, 1)->nullable()->after('tensionArterielle');
            }
            if (! Schema::hasColumn('consultations', 'frequenceCardiaque')) {
                $table->integer('frequenceCardiaque')->nullable()->after('temperature');
            }
            if (! Schema::hasColumn('consultations', 'saturationO2')) {
                $table->integer('saturationO2')->nullable()->after('frequenceCardiaque');
            }
            if (! Schema::hasColumn('consultations', 'deleted_at')) {
                $table->softDeletes()->after('updated_at');
            }
        });

        // === HOSPITALISATIONS ===
        Schema::table('hospitalisations', function (Blueprint $table): void {
            if (! Schema::hasColumn('hospitalisations', 'dateEntreePrevue')) {
                $table->dateTime('dateEntreePrevue')->nullable()->after('lit');
            }
            if (! Schema::hasColumn('hospitalisations', 'dateSortiePrevue')) {
                $table->dateTime('dateSortiePrevue')->nullable()->after('dateEntreePrevue');
            }
            if (! Schema::hasColumn('hospitalisations', 'dateSortieReelle')) {
                $table->dateTime('dateSortieReelle')->nullable()->after('dateSortiePrevue');
            }
            if (! Schema::hasColumn('hospitalisations', 'modeEntree')) {
                $table->string('modeEntree', 30)->nullable()->after('dateSortieReelle');
            }
            if (! Schema::hasColumn('hospitalisations', 'modeSortie')) {
                $table->string('modeSortie', 50)->nullable()->after('modeEntree');
            }
        });

        // === MISE EN OBSERVATIONS ===
        Schema::table('mise_en_observations', function (Blueprint $table): void {
            if (! Schema::hasColumn('mise_en_observations', 'signesVitaux')) {
                $table->json('signesVitaux')->nullable()->after('dureeObservation');
            }
            if (! Schema::hasColumn('mise_en_observations', 'evolution')) {
                $table->text('evolution')->nullable()->after('signesVitaux');
            }
        });

        // === REFERENCES ===
        Schema::table('references', function (Blueprint $table): void {
            if (! Schema::hasColumn('references', 'idGerantDecision')) {
                $table->unsignedBigInteger('idGerantDecision')->nullable()->after('idPrescripteur');
            }
            if (! Schema::hasColumn('references', 'dateDecision')) {
                $table->dateTime('dateDecision')->nullable()->after('motifRefus');
            }
        });
    }

    public function down(): void
    {
        // Suppression impossible car les colonnes peuvent contenir des données.
        // Migration irréversible intentionnellement.
    }
};
