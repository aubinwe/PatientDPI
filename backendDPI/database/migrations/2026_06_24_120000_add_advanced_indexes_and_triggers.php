<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // === PERFORMANCE INDEXES ===

        // Full-text indexes for search
        DB::statement('ALTER TABLE users ADD FULLTEXT INDEX users_search_fulltext (nom, prenom, telephone, email)');
        DB::statement('ALTER TABLE dossier_patients ADD FULLTEXT INDEX dossier_search_fulltext (numeroDossier)');

        // Composite indexes for common query patterns
        Schema::table('consultations', function (Blueprint $table): void {
            $table->index(['idDossier', 'dateConsultation'], 'idx_consultations_dossier_date');
        });

        Schema::table('actes_medicals', function (Blueprint $table): void {
            $table->index(['idDossier', 'type_acte', 'dateDebut'], 'idx_actes_dossier_type_date');
        });

        Schema::table('references', function (Blueprint $table): void {
            $table->index(['idDossier', 'statut'], 'idx_references_dossier_statut');
            $table->index(['type', 'statut', 'created_at'], 'idx_references_type_statut_date');
        });

        Schema::table('patients', function (Blueprint $table): void {
            $table->index('idUser', 'idx_patients_user');
            $table->index('dateNaissance', 'idx_patients_date_naissance');
        });

        Schema::table('gerants', function (Blueprint $table): void {
            $table->index('idUser', 'idx_gerants_user');
            $table->index('idService', 'idx_gerants_service');
        });

        Schema::table('prescripteurs', function (Blueprint $table): void {
            $table->index('idGerant', 'idx_prescripteurs_gerant');
        });

        Schema::table('antecedents', function (Blueprint $table): void {
            $table->index('idDossier', 'idx_antecedents_dossier');
            $table->index('typeAntecedent', 'idx_antecedents_type');
        });

        Schema::table('services', function (Blueprint $table): void {
            $table->index('idSanitaire', 'idx_services_sanitaire');
        });

        Schema::table('mise_en_observations', function (Blueprint $table): void {
            $table->index('statutObservation', 'idx_observations_statut');
        });

        // Index for auth lookups
        Schema::table('users', function (Blueprint $table): void {
            $table->index(['email', 'password'], 'idx_users_auth');
        });

        // === MYSQL TRIGGERS ===

        // Trigger 1: Auto-generate numeroDossier for dossier_patients (if not set by PHP)
        DB::unprepared('
            CREATE TRIGGER generate_numero_dossier
            BEFORE INSERT ON dossier_patients
            FOR EACH ROW
            BEGIN
                DECLARE year_prefix VARCHAR(15);
                DECLARE next_num INT;
                IF NEW.numeroDossier IS NULL THEN
                    SET year_prefix = CONCAT("DOS-", YEAR(NOW()), "-");
                    SELECT COALESCE(MAX(CAST(SUBSTRING(numeroDossier, 10) AS UNSIGNED)), 0) + 1
                    INTO next_num
                    FROM dossier_patients
                    WHERE numeroDossier LIKE CONCAT(year_prefix, "%");
                    SET NEW.numeroDossier = CONCAT(year_prefix, LPAD(next_num, 5, "0"));
                END IF;
            END
        ');

        // Trigger 2: Auto-set dateConsultation to NOW() if not provided
        DB::unprepared('
            CREATE TRIGGER set_consultation_date
            BEFORE INSERT ON consultations
            FOR EACH ROW
            BEGIN
                IF NEW.dateConsultation IS NULL THEN
                    SET NEW.dateConsultation = NOW();
                END IF;
            END
        ');

        // Trigger 3: Prevent duplicate active dossier per patient
        DB::unprepared('
            CREATE TRIGGER check_duplicate_dossier
            BEFORE INSERT ON dossier_patients
            FOR EACH ROW
            BEGIN
                DECLARE existing_count INT;
                SELECT COUNT(*) INTO existing_count
                FROM dossier_patients
                WHERE idPatient = NEW.idPatient AND deleted_at IS NULL;
                IF existing_count > 0 THEN
                    SIGNAL SQLSTATE "45000"
                    SET MESSAGE_TEXT = "Un dossier actif existe déjà pour ce patient";
                END IF;
            END
        ');
    }

    public function down(): void
    {
        // Drop triggers
        DB::unprepared('DROP TRIGGER IF EXISTS generate_numero_dossier');
        DB::unprepared('DROP TRIGGER IF EXISTS set_consultation_date');
        DB::unprepared('DROP TRIGGER IF EXISTS check_duplicate_dossier');

        // Drop indexes
        Schema::table('users', function (Blueprint $table): void {
            $table->dropIndex('idx_users_auth');
        });
        Schema::table('users', function (Blueprint $table): void {
            $table->dropIndex('users_search_fulltext');
        });
        Schema::table('dossier_patients', function (Blueprint $table): void {
            $table->dropIndex('dossier_search_fulltext');
        });
        Schema::table('consultations', function (Blueprint $table): void {
            $table->dropIndex('idx_consultations_dossier_date');
        });
        Schema::table('actes_medicals', function (Blueprint $table): void {
            $table->dropIndex('idx_actes_dossier_type_date');
        });
        Schema::table('references', function (Blueprint $table): void {
            $table->dropIndex('idx_references_dossier_statut');
            $table->dropIndex('idx_references_type_statut_date');
        });
        Schema::table('patients', function (Blueprint $table): void {
            $table->dropIndex('idx_patients_user');
            $table->dropIndex('idx_patients_date_naissance');
        });
        Schema::table('gerants', function (Blueprint $table): void {
            $table->dropIndex('idx_gerants_user');
            $table->dropIndex('idx_gerants_service');
        });
        Schema::table('prescripteurs', function (Blueprint $table): void {
            $table->dropIndex('idx_prescripteurs_gerant');
        });
        Schema::table('antecedents', function (Blueprint $table): void {
            $table->dropIndex('idx_antecedents_dossier');
            $table->dropIndex('idx_antecedents_type');
        });
        Schema::table('services', function (Blueprint $table): void {
            $table->dropIndex('idx_services_sanitaire');
        });
        Schema::table('mise_en_observations', function (Blueprint $table): void {
            $table->dropIndex('idx_observations_statut');
        });
    }
};
