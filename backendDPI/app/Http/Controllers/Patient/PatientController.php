<?php

declare(strict_types=1);

namespace App\Http\Controllers\Patient;

use App\Http\Controllers\Controller;
use App\Http\Resources\ConsultationResource;
use App\Http\Resources\DossierPatientResource;
use App\Http\Resources\HospitalisationResource;
use App\Http\Resources\MiseEnObservationResource;
use App\Http\Resources\PatientResource;
use App\Http\Resources\ReferenceResource;
use App\Models\Consultation;
use App\Models\DocumentMedical;
use App\Models\DossierPatient;
use App\Models\Hospitalisation;
use App\Models\MiseEnObservation;
use App\Models\Reference;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;

class PatientController extends Controller
{
    public function statistiques(): JsonResponse
    {
        $dossier = $this->getDossierPatient();

        if ($dossier === null) {
            return response()->json([
                'data' => [
                    'consultationsEffectuees' => 0,
                    'hospitalisations' => 0,
                    'misesEnObservation' => 0,
                    'referencesRecues' => 0,
                    'documentsDisponibles' => 0,
                ],
            ]);
        }

        $idDossier = $dossier->idDossier;

        return response()->json([
            'data' => [
                'consultationsEffectuees' => Consultation::where('idDossier', $idDossier)->count(),
                'hospitalisations' => Hospitalisation::whereHas('acteMedical', fn ($q) => $q->where('idDossier', $idDossier))->count(),
                'misesEnObservation' => MiseEnObservation::whereHas('acteMedical', fn ($q) => $q->where('idDossier', $idDossier))->count(),
                'referencesRecues' => Reference::where('idDossier', $idDossier)->count(),
                'documentsDisponibles' => $dossier->documentsMedicaux()->count(),
            ],
        ]);
    }

    public function informationsMedicales(): JsonResponse
    {
        $patient = auth()->user()->patient;

        if ($patient === null) {
            return response()->json(['message' => 'Aucun profil patient trouvé'], 404);
        }

        $dossier = DossierPatient::query()
            ->with([
                'patient.user:idUser,nom,prenom,sexe,telephone,email',
                'antecedents',
                'consultations.prescripteur.gerant.user:idUser,nom,prenom',
                'actesMedical.hospitalisation',
                'actesMedical.miseEnObservation',
                'references',
            ])
            ->where('idPatient', $patient->idPatient)
            ->first();

        return response()->json([
            'data' => [
                'patient' => new PatientResource($patient->load('user:idUser,nom,prenom,sexe,telephone,email')),
                'dossier' => $dossier ? new DossierPatientResource($dossier) : null,
            ],
        ]);
    }

    public function mesConsultations(): JsonResponse
    {
        $dossier = $this->getDossierPatient();
        if ($dossier === null) {
            return response()->json(['data' => []]);
        }

        return response()->json([
            'data' => ConsultationResource::collection(
                $dossier->consultations()->with('prescripteur.gerant.user:idUser,nom,prenom')->get()
            ),
        ]);
    }

    public function mesHospitalisations(): JsonResponse
    {
        $dossier = $this->getDossierPatient();
        if ($dossier === null) {
            return response()->json(['data' => []]);
        }

        $hospitalisations = $dossier->actesMedical()
            ->with('hospitalisation')
            ->get()
            ->pluck('hospitalisation')
            ->filter();

        $hospitalisations->each(function ($h): void {
            if ($h && ! $h->relationLoaded('acteMedical')) {
                $h->load('acteMedical.dossierPatient.patient.user:idUser,nom,prenom');
            }
        });

        return response()->json([
            'data' => HospitalisationResource::collection($hospitalisations->values()),
        ]);
    }

    public function mesObservations(): JsonResponse
    {
        $dossier = $this->getDossierPatient();
        if ($dossier === null) {
            return response()->json(['data' => []]);
        }

        $observations = $dossier->actesMedical()
            ->with('miseEnObservation')
            ->get()
            ->pluck('miseEnObservation')
            ->filter();

        $observations->each(function ($o): void {
            if ($o && ! $o->relationLoaded('acteMedical')) {
                $o->load('acteMedical.dossierPatient.patient.user:idUser,nom,prenom');
            }
        });

        return response()->json([
            'data' => MiseEnObservationResource::collection($observations->values()),
        ]);
    }

    public function mesReferences(): JsonResponse
    {
        $dossier = $this->getDossierPatient();
        if ($dossier === null) {
            return response()->json(['data' => []]);
        }

        return response()->json([
            'data' => ReferenceResource::collection(
                $dossier->references()->with('dossierPatient.patient.user:idUser,nom,prenom')->get()
            ),
        ]);
    }

    public function mesDocuments(): JsonResponse
    {
        $dossier = $this->getDossierPatient();
        if ($dossier === null) {
            return response()->json(['data' => []]);
        }

        $documents = $dossier->documentsMedicaux()->orderBy('created_at', 'desc')->get();

        return response()->json(['data' => $documents]);
    }

    public function mesOrdonnances(): JsonResponse
    {
        $dossier = $this->getDossierPatient();
        if ($dossier === null) {
            return response()->json(['data' => []]);
        }

        $ordonnances = $dossier->ordonnances()
            ->with('lignes', 'prescripteur.gerant.user:idUser,nom,prenom')
            ->orderBy('created_at', 'desc')
            ->get();

        return response()->json(['data' => $ordonnances]);
    }

    public function telechargerDocument(int $id): JsonResponse
    {
        $doc = DocumentMedical::findOrFail($id);

        if (! Storage::disk('local')->exists($doc->cheminFichier)) {
            return response()->json(['message' => 'Fichier non trouvé.'], 404);
        }

        return Storage::disk('local')->download($doc->cheminFichier, $doc->nomFichier);
    }

    public function uploaderDocument(Request $request): JsonResponse
    {
        $dossier = $this->getDossierPatient();
        if ($dossier === null) {
            return response()->json(['message' => 'Aucun dossier patient trouvé.'], 404);
        }

        $validated = $request->validate([
            'typeDocument' => ['required', 'in:radio,echo,labo,compte_rendu,ordonnance,autre'],
            'fichier' => ['required', 'file', 'max:10240', 'mimes:pdf,jpg,jpeg,png,doc,docx,xls,xlsx'],
        ]);

        $file = $request->file('fichier');
        $chemin = $file->store('documents');

        $document = DocumentMedical::create([
            'idDossier' => $dossier->idDossier,
            'typeDocument' => $validated['typeDocument'],
            'nomFichier' => $file->getClientOriginalName(),
            'cheminFichier' => $chemin,
            'taille' => $file->getSize(),
            'mimeType' => $file->getMimeType(),
            'idUploader' => auth()->id(),
        ]);

        return response()->json([
            'message' => 'Document uploadé avec succès.',
            'data' => $document,
        ], 201);
    }

    public function updateProfil(Request $request): JsonResponse
    {
        $user = auth()->user();

        $validated = $request->validate([
            'telephone' => ['sometimes', 'string', 'unique:users,telephone,'.$user->idUser.',idUser'],
            'password' => ['sometimes', 'string', 'min:8', 'confirmed'],
            'password_confirmation' => ['required_with:password', 'string', 'min:8'],
        ]);

        if (isset($validated['password'])) {
            $validated['password'] = Hash::make($validated['password']);
            $user->update(['password' => $validated['password']]);
        }

        if (isset($validated['telephone'])) {
            $user->update(['telephone' => $validated['telephone']]);
        }

        return response()->json([
            'message' => 'Profil mis à jour.',
            'data' => new PatientResource($user->patient->load('user:idUser,nom,prenom,sexe,telephone,email')),
        ]);
    }

    private function getDossierPatient(): ?DossierPatient
    {
        $patient = auth()->user()->patient;
        if ($patient === null) {
            return null;
        }

        return DossierPatient::where('idPatient', $patient->idPatient)->first();
    }
}
