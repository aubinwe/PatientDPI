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
        Schema::create('mise_en_observations', function (Blueprint $table): void {
            $table->id('idObservation');
            $table->foreignId('idActe')->constrained('actes_medicals', 'idActe')->cascadeOnDelete();
            $table->enum('statutObservation', ['en_cours', 'terminee', 'hospitalisee']);
            $table->integer('dureeObservation')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('mise_en_observations');
    }
};
