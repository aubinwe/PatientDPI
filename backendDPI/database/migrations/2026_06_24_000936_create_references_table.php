<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('references', function (Blueprint $table): void {
            $table->id('idReference');
            $table->foreignId('idConsultation')->constrained('consultations', 'idConsultation')->cascadeOnDelete();
            $table->foreignId('idDossier')->constrained('dossier_patients', 'idDossier')->cascadeOnDelete();
            $table->enum('type', ['reference', 'contre_reference']);
            $table->enum('niveauUrgence', ['urgent', 'semi_urgent', 'non_urgent']);
            $table->text('descriptionRef');
            $table->string('structureDepart');
            $table->string('structureDestination')->nullable();
            $table->enum('statut', ['en_attente', 'acceptee', 'refusee', 'traitee'])->default('en_attente');
            $table->foreignId('idPrescripteur')->constrained('prescripteurs', 'idPrescripteur')->restrictOnDelete();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('references');
    }
};
