<?php

declare(strict_types=1);

namespace App\Http\Controllers\Gerant;

use App\Http\Controllers\Controller;
use App\Http\Requests\Gerant\CreateAdmissionRequest;
use App\Http\Resources\HospitalisationResource;
use App\Models\ActeMedical;
use App\Models\DossierPatient;
use App\Models\Hospitalisation;
use App\Models\Prescripteur;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdmissionController extends Controller
{
    public function index(): JsonResponse
    {
        $idService = auth()->user()->gerant->idService;

        $admissions = Hospitalisation::whereHas('acteMedical.prescripteur.gerant', function ($query) use ($idService): void {
            $query->where('idService', $idService);
        })->with([
            'acteMedical.dossierPatient.patient.user:idUser,nom,prenom',
            'acteMedical.prescripteur.gerant.service:idService,nomService',
            'acteMedical.prescripteur.gerant.user:idUser,nom,prenom',
        ])->paginate(15);

        return response()->json([
            'data' => HospitalisationResource::collection($admissions),
            'meta' => [
                'current_page' => $admissions->currentPage(),
                'last_page' => $admissions->lastPage(),
                'per_page' => $admissions->perPage(),
                'total' => $admissions->total(),
            ],
            'links' => [
                'first' => $admissions->url(1),
                'last' => $admissions->url($admissions->lastPage()),
                'prev' => $admissions->previousPageUrl(),
                'next' => $admissions->nextPageUrl(),
            ],
        ]);
    }

    public function store(CreateAdmissionRequest $request): JsonResponse
    {
        $user = auth()->user();

        if ($user->prescripteur !== null) {
            $idPrescripteur = $user->prescripteur->idPrescripteur;
        } else {
            $idPrescripteur = $request->idPrescripteur;

            if ($idPrescripteur === null) {
                $idService = $user->gerant->idService;
                $prescripteur = Prescripteur::whereHas('gerant', fn ($q) => $q->where('idService', $idService))->first();

                if ($prescripteur === null) {
                    return response()->json(['message' => 'Aucun prescripteur trouvé dans ce service.'], 400);
                }

                $idPrescripteur = $prescripteur->idPrescripteur;
            }
        }

        $dossier = DossierPatient::where('idPatient', $request->idPatient)->firstOrFail();

        $acteMedical = ActeMedical::create([
            'idDossier' => $dossier->idDossier,
            'idPrescripteur' => $idPrescripteur,
            'dateDebut' => $request->dateAdmission ? Carbon::parse($request->dateAdmission) : now(),
            'motif' => $request->motif,
            'type_acte' => 'hospitalisation',
        ]);

        $hospitalisation = Hospitalisation::create([
            'idActe' => $acteMedical->idActe,
            'dateAdmission' => $request->dateAdmission ? Carbon::parse($request->dateAdmission) : now(),
            'typeAdmission' => $request->typeAdmission ?? 'programme',
            'statutHospi' => 'en_cours',
        ]);

        return response()->json([
            'data' => new HospitalisationResource($hospitalisation->load('acteMedical.dossierPatient.patient.user:idUser,nom,prenom')),
            'message' => 'Admission créée avec succès.',
        ], 201);
    }

    public function show(int $id): JsonResponse
    {
        $hospitalisation = Hospitalisation::with([
            'acteMedical.dossierPatient.patient.user:idUser,nom,prenom',
            'acteMedical.prescripteur.gerant.service:idService,nomService',
            'acteMedical.prescripteur.gerant.user:idUser,nom,prenom',
            'acteMedical.prescripteur:idPrescripteur,specialite,idGerant',
        ])->findOrFail($id);

        return response()->json([
            'data' => new HospitalisationResource($hospitalisation),
        ]);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $hospitalisation = Hospitalisation::findOrFail($id);

        $validated = $request->validate([
            'statutHospi' => ['sometimes', 'in:en_cours,terminee,transferee,decede'],
            'chambre' => ['sometimes', 'nullable', 'string'],
            'lit' => ['sometimes', 'nullable', 'string'],
            'typeAdmission' => ['sometimes', 'nullable', 'in:urgence,programme,pas_urgence'],
            'dateAdmission' => ['sometimes', 'nullable', 'date'],
        ]);

        $hospitalisation->update($validated);

        return response()->json([
            'data' => new HospitalisationResource($hospitalisation->load([
                'acteMedical.dossierPatient.patient.user:idUser,nom,prenom',
                'acteMedical.prescripteur.gerant.service:idService,nomService',
                'acteMedical.prescripteur.gerant.user:idUser,nom,prenom',
            ])),
            'message' => 'Admission mise à jour.',
        ]);
    }

    public function destroy(int $id): JsonResponse
    {
        $hospitalisation = Hospitalisation::findOrFail($id);
        $hospitalisation->delete();

        return response()->json(['message' => 'Admission supprimée avec succès.']);
    }
}
