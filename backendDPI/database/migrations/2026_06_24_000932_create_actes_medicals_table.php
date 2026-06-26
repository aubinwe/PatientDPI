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
        Schema::create('actes_medicals', function (Blueprint $table): void {
            $table->id('idActe');
            $table->foreignId('idDossier')->constrained('dossier_patients', 'idDossier')->cascadeOnDelete();
            $table->foreignId('idPrescripteur')->constrained('prescripteurs', 'idPrescripteur')->restrictOnDelete();
            $table->date('dateDebut');
            $table->date('dateFin')->nullable();
            $table->text('motif');
            $table->string('type_acte');
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('actes_medicals');
    }
};
