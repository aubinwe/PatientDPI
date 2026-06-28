<?php

use App\Http\Controllers\Administrateur\AdminController;
use App\Http\Controllers\Administrateur\RegionProvinceController;
use App\Http\Controllers\Administrateur\ServiceController;
use App\Http\Controllers\Administrateur\StructureController;
use App\Http\Controllers\Administrateur\UtilisateurController;
use App\Http\Controllers\Auth\AuthController;
use App\Http\Controllers\Gerant\AdmissionController;
use App\Http\Controllers\Gerant\GerantController;
use App\Http\Controllers\Gerant\ReferenceController as GerantReferenceController;
use App\Http\Controllers\Patient\DossierPatientController;
use App\Http\Controllers\Patient\OrdonnanceController as PatientOrdonnanceController;
use App\Http\Controllers\Patient\PatientController;
use App\Http\Controllers\Prescripteur\ActesMedicalController;
use App\Http\Controllers\Prescripteur\AntecedentController;
use App\Http\Controllers\Prescripteur\ConsultationController;
use App\Http\Controllers\Prescripteur\DashboardController as PrescripteurDashboardController;
use App\Http\Controllers\Prescripteur\DossierPatientController as PrescripteurDossierPatientController;
use App\Http\Controllers\Prescripteur\HospitalisationController;
use App\Http\Controllers\Prescripteur\MiseEnObservationController;
use App\Http\Controllers\Prescripteur\OrdonnanceController;
use App\Http\Controllers\Prescripteur\ReferenceController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Authentification
|--------------------------------------------------------------------------
*/
Route::prefix('auth')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);
    Route::post('/forgot-password', [AuthController::class, 'forgotPassword']);
    Route::post('/reset-password', [AuthController::class, 'resetPassword']);

    Route::middleware('auth:api')->group(function () {
        Route::post('/logout', [AuthController::class, 'logout']);
        Route::post('/refresh', [AuthController::class, 'refresh']);
        Route::get('/me', [AuthController::class, 'me']);
    });
});

/*
|--------------------------------------------------------------------------
| Routes publiques (sans authentification)
|--------------------------------------------------------------------------
*/
Route::get('/public/structures-liste', [GerantController::class, 'listStructures']);
Route::get('/public/services-liste', [GerantController::class, 'listServices']);

/*
|--------------------------------------------------------------------------
| Routes protégées par JWT
|--------------------------------------------------------------------------
*/
Route::middleware('auth:api')->group(function () {

    /*
    | Patient
    |-------------------------------------------------------------------------
    */
    Route::middleware('role:patient')->prefix('patient')->group(function () {
        Route::get('/statistiques', [PatientController::class, 'statistiques']);
        Route::get('/dossier', [DossierPatientController::class, 'monDossier']);
        Route::get('/informations-medicales', [PatientController::class, 'informationsMedicales']);
        Route::get('/consultations', [PatientController::class, 'mesConsultations']);
        Route::get('/hospitalisations', [PatientController::class, 'mesHospitalisations']);
        Route::get('/observations', [PatientController::class, 'mesObservations']);
        Route::get('/references', [PatientController::class, 'mesReferences']);
        Route::get('/documents', [PatientController::class, 'mesDocuments']);
        Route::post('/documents/upload', [PatientController::class, 'uploaderDocument']);
        Route::get('/documents/{id}/download', [PatientController::class, 'telechargerDocument']);
        Route::get('/ordonnances', [PatientController::class, 'mesOrdonnances']);
        Route::put('/profil', [PatientController::class, 'updateProfil']);
        Route::get('/ordonnances/{id}/pdf', [PatientOrdonnanceController::class, 'downloadPdf']);
    });

    /*
    | Gérant (accessible aussi au prescripteur)
    |-------------------------------------------------------------------------
    */
    Route::middleware('role:gerant,prescripteur')->prefix('gerant')->group(function () {
        Route::get('/dashboard', [GerantController::class, 'statistiques']);
        Route::get('/dossiers/search', [DossierPatientController::class, 'search']);
        Route::apiResource('/dossiers', DossierPatientController::class)->except(['show']);
        Route::post('/dossiers/pour-patient', [DossierPatientController::class, 'storeForPatient']);
        Route::get('/dossiers/{dossier}', [DossierPatientController::class, 'show']);
        Route::apiResource('/admissions', AdmissionController::class);
        Route::get('/patients/search', [GerantController::class, 'searchPatients']);
        Route::get('/patients-sans-dossier/search', [GerantController::class, 'searchPatientsSansDossier']);
        Route::get('/services-liste', [GerantController::class, 'listServices']);
        Route::get('/structures-liste', [GerantController::class, 'listStructures']);
        Route::get('/prescripteurs/{idService}', [GerantController::class, 'listPrescripteurs']);
        Route::get('/mes-prescripteurs', [GerantController::class, 'monServicePrescripteurs']);
        Route::get('/patients-affectes', [GerantController::class, 'patientsAffectes']);
        Route::post('/affectations', [GerantController::class, 'affecterPatient']);
        Route::get('/references/recues', [GerantReferenceController::class, 'index']);
        Route::post('/references/{id}/accepter', [GerantReferenceController::class, 'accepter']);
        Route::post('/references/{id}/refuser', [GerantReferenceController::class, 'refuser']);
        Route::post('/references/{id}/transferer', [GerantReferenceController::class, 'transferer']);
        Route::get('/prescripteurs-disponibles/{idService}', [GerantReferenceController::class, 'prescripteursDisponibles']);
        Route::get('/statistiques', [GerantController::class, 'statistiques']);
    });

    /*
    | Prescripteur
    |-------------------------------------------------------------------------
    */
    Route::middleware('role:prescripteur')->prefix('prescripteur')->group(function () {
        Route::get('/dashboard', [PrescripteurDashboardController::class, 'statistiques']);
        Route::get('/statistiques', [PrescripteurDashboardController::class, 'statistiques']);

        // Dossier patient (prescripteur)
        Route::get('/dossiers/{id}', [PrescripteurDossierPatientController::class, 'show']);
        Route::put('/dossiers/{id}', [PrescripteurDossierPatientController::class, 'update']);

        // Consultations
        Route::apiResource('/consultations', ConsultationController::class);

        // Hospitalisations
        Route::apiResource('/hospitalisations', HospitalisationController::class);
        Route::post('/hospitalisations/{id}/sortie', [HospitalisationController::class, 'sortie']);

        // Observations
        Route::apiResource('/observations', MiseEnObservationController::class);
        Route::post('/observations/{id}/cloturer', [MiseEnObservationController::class, 'cloturer']);
        Route::post('/observations/{id}/hospitaliser', [MiseEnObservationController::class, 'hospitaliser']);

        // Actes médicaux
        Route::apiResource('/actes-medicaux', ActesMedicalController::class);

        // Références
        Route::apiResource('/references', ReferenceController::class);
        Route::post('/references/{id}/envoyer', [ReferenceController::class, 'envoyer']);
        Route::get('/references/{id}/fiche', [ReferenceController::class, 'genererFiche']);
        Route::post('/contre-references', [ReferenceController::class, 'contreReference']);
        Route::get('/contre-references/{id}/fiche', [ReferenceController::class, 'genererFiche']);

        // Antécédents
        Route::post('/antecedents', [AntecedentController::class, 'store']);
        Route::get('/antecedents/{idDossier}', [AntecedentController::class, 'index']);
        Route::put('/antecedents/{id}', [AntecedentController::class, 'update']);
        Route::delete('/antecedents/{id}', [AntecedentController::class, 'destroy']);

        // Ordonnances
        Route::apiResource('/ordonnances', OrdonnanceController::class);
        Route::get('/ordonnances/{id}/pdf', [OrdonnanceController::class, 'genererPdf']);

        // Disponibilité
        Route::post('/disponibilite', [PrescripteurDashboardController::class, 'updateDisponibilite']);
    });

    /*
    | Administrateur
    |-------------------------------------------------------------------------
    */
    Route::middleware('role:administrateur')->prefix('admin')->group(function () {
        Route::get('/dashboard', [AdminController::class, 'statistiques']);

        // Utilisateurs
        Route::apiResource('/utilisateurs', UtilisateurController::class);
        Route::post('/utilisateurs/{id}/suspendre', [UtilisateurController::class, 'suspendre']);
        Route::post('/utilisateurs/{id}/reset-password', [UtilisateurController::class, 'resetPassword']);

        // Services
        Route::apiResource('/services', ServiceController::class);
        Route::get('/services-liste', [ServiceController::class, 'liste']);

        // Structures sanitaires
        Route::apiResource('/structures', StructureController::class);
        Route::get('/structures-liste', [StructureController::class, 'liste']);

        // Audit
        Route::get('/audit', [AdminController::class, 'audit']);

        // Régions et provinces (Burkina Faso)
        Route::get('/regions', [RegionProvinceController::class, 'regions']);
        Route::get('/provinces', [RegionProvinceController::class, 'provinces']);
        Route::get('/regions-provinces', [RegionProvinceController::class, 'all']);

        // Rapports & Statistiques
        Route::get('/statistiques', [AdminController::class, 'statistiques']);
        Route::get('/rapports/mensuel', [AdminController::class, 'rapportMensuel']);
        Route::get('/rapports/structures', [AdminController::class, 'rapportStructures']);
    });
});
