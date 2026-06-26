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
        Schema::create('patients', function (Blueprint $table): void {
            $table->id('idPatient');
            $table->foreignId('idUser')->constrained('users', 'idUser')->cascadeOnDelete();
            $table->string('lieuNaissance');
            $table->date('dateNaissance');
            $table->string('nomMere')->nullable();
            $table->string('prenomMere')->nullable();
            $table->string('nomPere')->nullable();
            $table->string('prenomPere')->nullable();
            $table->string('nomPersonnePrevenir')->nullable();
            $table->string('prenomPersonnePrevenir')->nullable();
            $table->string('contactPrevenir')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('patients');
    }
};
