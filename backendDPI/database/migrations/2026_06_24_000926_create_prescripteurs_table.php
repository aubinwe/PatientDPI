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
        Schema::create('prescripteurs', function (Blueprint $table): void {
            $table->id('idPrescripteur');
            $table->foreignId('idGerant')->constrained('gerants', 'idGerant')->cascadeOnDelete();
            $table->string('specialite');
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('prescripteurs');
    }
};
