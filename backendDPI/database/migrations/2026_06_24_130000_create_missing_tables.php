<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // === AUDIT LOGS ===
        Schema::create('audit_logs', function (Blueprint $table): void {
            $table->id('idLog');
            $table->unsignedBigInteger('idUser')->nullable();
            $table->string('action'); // CREATE, UPDATE, DELETE, LOGIN, VIEW
            $table->string('table_concernee');
            $table->unsignedBigInteger('id_enregistrement')->nullable();
            $table->json('ancienne_valeur')->nullable();
            $table->json('nouvelle_valeur')->nullable();
            $table->string('ip_address', 45)->nullable();
            $table->text('user_agent')->nullable();
            $table->timestamp('created_at')->useCurrent();

            $table->index('idUser', 'idx_audit_user');
            $table->index('action', 'idx_audit_action');
            $table->index('table_concernee', 'idx_audit_table');
            $table->index('created_at', 'idx_audit_date');
        });

        // === NOTIFICATIONS ===
        Schema::create('notifications', function (Blueprint $table): void {
            $table->id('idNotification');
            $table->unsignedBigInteger('idUser');
            $table->string('type'); // reference_recue, reference_acceptee, patient_admis, etc.
            $table->string('titre');
            $table->text('message');
            $table->boolean('lu')->default(false);
            $table->json('data')->nullable();
            $table->timestamp('created_at')->useCurrent();

            $table->foreign('idUser')->references('idUser')->on('users')->onDelete('cascade');
            $table->index(['idUser', 'lu'], 'idx_notifications_user_lu');
            $table->index('created_at', 'idx_notifications_date');
        });

        // === DOCUMENTS MEDICAUX ===
        Schema::create('documents_medicaux', function (Blueprint $table): void {
            $table->id('idDocument');
            $table->unsignedBigInteger('idDossier');
            $table->enum('typeDocument', ['radio', 'echo', 'labo', 'compte_rendu', 'ordonnance', 'autre']);
            $table->string('nomFichier');
            $table->string('cheminFichier');
            $table->unsignedBigInteger('taille')->nullable();
            $table->string('mimeType', 100)->nullable();
            $table->unsignedBigInteger('idUploader');
            $table->softDeletes();
            $table->timestamps();

            $table->foreign('idDossier')->references('idDossier')->on('dossier_patients')->onDelete('cascade');
            $table->foreign('idUploader')->references('idUser')->on('users');
            $table->index('typeDocument', 'idx_documents_type');
        });

        // === STATISTIQUES JOURNALIERES ===
        Schema::create('statistiques_journalieres', function (Blueprint $table): void {
            $table->id();
            $table->unsignedBigInteger('idSanitaire');
            $table->date('date');
            $table->integer('nbAdmissions')->default(0);
            $table->integer('nbSorties')->default(0);
            $table->integer('nbConsultations')->default(0);
            $table->integer('nbHospitalisations')->default(0);
            $table->integer('nbObservations')->default(0);
            $table->integer('nbReferences')->default(0);
            $table->integer('nbContreReferences')->default(0);
            $table->timestamp('generated_at')->useCurrent();

            $table->foreign('idSanitaire')->references('idSanitaire')->on('structure_sanitaires');
            $table->unique(['idSanitaire', 'date'], 'idx_stats_unique');
        });

        // === SEQUENCES (pour numérotation concurrente) ===
        Schema::create('sequences', function (Blueprint $table): void {
            $table->string('prefixe', 10)->primary(); // DOS, ADM, REF, CRF, CSL, ORD
            $table->year('annee');
            $table->integer('valeur')->default(0);
            $table->unique(['prefixe', 'annee'], 'idx_sequence_unique');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('sequences');
        Schema::dropIfExists('statistiques_journalieres');
        Schema::dropIfExists('documents_medicaux');
        Schema::dropIfExists('notifications');
        Schema::dropIfExists('audit_logs');
    }
};
