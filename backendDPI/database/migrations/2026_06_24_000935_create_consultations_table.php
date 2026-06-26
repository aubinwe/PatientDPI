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
        Schema::create('consultations', function (Blueprint $table): void {
            $table->id('idConsultation');
            $table->foreignId('idPrescripteur')->constrained('prescripteurs', 'idPrescripteur')->restrictOnDelete();
            $table->foreignId('idDossier')->constrained('dossier_patients', 'idDossier')->cascadeOnDelete();
            $table->text('symptome');
            $table->date('dateConsultation');
            $table->text('diagnostic')->nullable();
            $table->text('ordonnance')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('consultations');
    }
};
