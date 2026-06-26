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
        Schema::create('structure_sanitaires', function (Blueprint $table): void {
            $table->id('idSanitaire');
            $table->string('nomSanitaire');
            $table->enum('typeStructure', ['CSPS', 'CMA', 'CHR', 'CHU']);
            $table->string('province');
            $table->string('region');
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('structure_sanitaires');
    }
};
