<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->index('role');
        });

        Schema::table('actes_medicals', function (Blueprint $table): void {
            $table->index('type_acte');
            $table->index('dateDebut');
        });

        Schema::table('consultations', function (Blueprint $table): void {
            $table->index('dateConsultation');
        });

        Schema::table('hospitalisations', function (Blueprint $table): void {
            $table->index('statutHospi');
        });

        Schema::table('dossier_patients', function (Blueprint $table): void {
            $table->index('dateCreation');
        });

        Schema::table('references', function (Blueprint $table): void {
            $table->index('structureDepart');
            $table->index('structureDestination');
            $table->index('statut');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->dropIndex(['role']);
        });

        Schema::table('actes_medicals', function (Blueprint $table): void {
            $table->dropIndex(['type_acte']);
            $table->dropIndex(['dateDebut']);
        });

        Schema::table('consultations', function (Blueprint $table): void {
            $table->dropIndex(['dateConsultation']);
        });

        Schema::table('hospitalisations', function (Blueprint $table): void {
            $table->dropIndex(['statutHospi']);
        });

        Schema::table('dossier_patients', function (Blueprint $table): void {
            $table->dropIndex(['dateCreation']);
        });

        Schema::table('references', function (Blueprint $table): void {
            $table->dropIndex(['structureDepart']);
            $table->dropIndex(['structureDestination']);
            $table->dropIndex(['statut']);
        });
    }
};
