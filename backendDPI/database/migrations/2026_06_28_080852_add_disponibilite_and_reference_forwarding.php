<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('prescripteurs', function (Blueprint $table) {
            $table->string('disponibilite', 20)->default('disponible')->after('numeroOrdre');
        });

        Schema::table('references', function (Blueprint $table) {
            $table->unsignedBigInteger('idServiceDestination')->nullable()->after('idPrescripteur');
            $table->unsignedBigInteger('idPrescripteurDestination')->nullable()->after('idServiceDestination');
        });
    }

    public function down(): void
    {
        Schema::table('prescripteurs', function (Blueprint $table) {
            $table->dropColumn('disponibilite');
        });

        Schema::table('references', function (Blueprint $table) {
            $table->dropColumn(['idServiceDestination', 'idPrescripteurDestination']);
        });
    }
};
