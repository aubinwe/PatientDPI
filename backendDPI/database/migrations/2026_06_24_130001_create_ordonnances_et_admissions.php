<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // === ADMISSIONS ===
        Schema::create('admissions', function (Blueprint $table): void {
            $table->id('idAdmission');
            $table->unsignedBigInteger('idPatient');
            $table->unsignedBigInteger('idService');
            $table->unsignedBigInteger('idGerant');
            $table->unsignedBigInteger('idReference')->nullable();
            $table->date('dateAdmission');
            $table->enum('heure', ['matin', 'apres_midi', 'nuit']);
            $table->enum('modeAdmission', ['direct', 'reference', 'urgence']);
            $table->enum('statut', ['en_attente', 'admis', 'sorti'])->default('en_attente');
            $table->string('numeroAdmission', 20)->unique();
            $table->timestamps();

            $table->foreign('idPatient')->references('idPatient')->on('patients');
            $table->foreign('idService')->references('idService')->on('services');
            $table->foreign('idGerant')->references('idGerant')->on('gerants');
            $table->foreign('idReference')->references('idReference')->on('references')->nullOnDelete();

            $table->index('statut', 'idx_admissions_statut');
            $table->index('dateAdmission', 'idx_admissions_date');
            $table->index('idService', 'idx_admissions_service');
        });

        // === ORDONNANCES ===
        Schema::create('ordonnances', function (Blueprint $table): void {
            $table->id('idOrdonnance');
            $table->unsignedBigInteger('idConsultation');
            $table->unsignedBigInteger('idPrescripteur');
            $table->unsignedBigInteger('idDossier');
            $table->string('numeroOrdonnance', 20)->unique();
            $table->decimal('valeur', 10, 2)->nullable()->comment('Valeur totale en FCFA');
            $table->text('instructions')->nullable();
            $table->date('datePrescription');
            $table->date('dateValidite')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->foreign('idConsultation')->references('idConsultation')->on('consultations');
            $table->foreign('idPrescripteur')->references('idPrescripteur')->on('prescripteurs');
            $table->foreign('idDossier')->references('idDossier')->on('dossier_patients');
            $table->index('idDossier', 'idx_ordonnances_dossier');
        });

        // === LIGNES ORDONNANCE ===
        Schema::create('lignes_ordonnance', function (Blueprint $table): void {
            $table->id('idLigne');
            $table->unsignedBigInteger('idOrdonnance');
            $table->string('medicament');
            $table->string('posologie');
            $table->string('frequence');
            $table->string('duree');
            $table->string('voieAdministration', 50)->nullable();
            $table->decimal('prixUnitaire', 10, 2)->nullable();
            $table->integer('quantite')->nullable();
            $table->text('instructions')->nullable();

            $table->foreign('idOrdonnance')->references('idOrdonnance')->on('ordonnances')->onDelete('cascade');
            $table->index('idOrdonnance', 'idx_lignes_ordonnance');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('lignes_ordonnance');
        Schema::dropIfExists('ordonnances');
        Schema::dropIfExists('admissions');
    }
};
