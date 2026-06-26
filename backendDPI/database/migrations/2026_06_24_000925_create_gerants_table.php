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
        Schema::create('gerants', function (Blueprint $table): void {
            $table->id('idGerant');
            $table->foreignId('idUser')->constrained('users', 'idUser')->cascadeOnDelete();
            $table->foreignId('idService')->nullable()->constrained('services', 'idService')->nullOnDelete();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('gerants');
    }
};
