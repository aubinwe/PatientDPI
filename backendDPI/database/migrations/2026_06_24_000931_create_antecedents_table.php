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
        Schema::create('antecedents', function (Blueprint $table): void {
            $table->id('idAntecedent');
            $table->foreignId('idDossier')->constrained('dossier_patients', 'idDossier')->cascadeOnDelete();
            $table->string('typeAntecedent');
            $table->text('description');
            $table->date('dateDeclaration');
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('antecedents');
    }
};
