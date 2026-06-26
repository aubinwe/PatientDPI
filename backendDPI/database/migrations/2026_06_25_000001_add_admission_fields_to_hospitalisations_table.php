<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('hospitalisations', function (Blueprint $table): void {
            if (! Schema::hasColumn('hospitalisations', 'dateAdmission')) {
                $table->dateTime('dateAdmission')->nullable()->after('idActe');
            }
            if (! Schema::hasColumn('hospitalisations', 'typeAdmission')) {
                $table->enum('typeAdmission', ['urgence', 'programme', 'pas_urgence'])->default('programme')->after('dateAdmission');
            }
        });
    }

    public function down(): void
    {
        Schema::table('hospitalisations', function (Blueprint $table): void {
            $table->dropColumn(['dateAdmission', 'typeAdmission']);
        });
    }
};
