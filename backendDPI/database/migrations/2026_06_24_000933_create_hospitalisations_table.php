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
        Schema::create('hospitalisations', function (Blueprint $table): void {
            $table->id('idHospitalisation');
            $table->foreignId('idActe')->constrained('actes_medicals', 'idActe')->cascadeOnDelete();
            $table->enum('statutHospi', ['en_cours', 'terminee', 'transferee']);
            $table->string('chambre')->nullable();
            $table->string('lit')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('hospitalisations');
    }
};
