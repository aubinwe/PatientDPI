<?php

declare(strict_types=1);

namespace App\Http\Controllers\Administrateur;

use App\Http\Controllers\Controller;
use App\Http\Resources\UtilisateurResource;
use App\Models\Administrateur;
use App\Models\Gerant;
use App\Models\Prescripteur;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class UtilisateurController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = User::query();

        if ($request->role) {
            $query->where('role', $request->role);
        }
        if ($request->statut) {
            $query->where('statut', $request->statut);
        }
        if ($request->search) {
            $query->where(function ($q) use ($request): void {
                $q->where('nom', 'like', "%{$request->search}%")
                    ->orWhere('prenom', 'like', "%{$request->search}%")
                    ->orWhere('email', 'like', "%{$request->search}%")
                    ->orWhere('telephone', 'like', "%{$request->search}%");
            });
        }

        $users = $query->orderBy('created_at', 'desc')->paginate(15);

        return response()->json([
            'data' => UtilisateurResource::collection($users),
            'meta' => [
                'current_page' => $users->currentPage(),
                'last_page' => $users->lastPage(),
                'per_page' => $users->perPage(),
                'total' => $users->total(),
            ],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'nom' => ['required', 'string', 'max:100'],
            'prenom' => ['required', 'string', 'max:100'],
            'email' => ['required', 'email', 'unique:users,email'],
            'telephone' => ['required', 'string', 'unique:users,telephone'],
            'sexe' => ['required', 'in:M,F'],
            'role' => ['required', 'in:patient,gerant,prescripteur,administrateur'],
            'password' => ['required', 'string', 'min:8'],
            'specialite' => ['nullable', 'string', 'max:100'],
            'idService' => ['nullable', 'integer', 'exists:services,idService'],
        ]);

        $user = User::create([
            ...$validated,
            'statut' => 'actif',
        ]);

        match ($user->role) {
            'gerant' => Gerant::create([
                'idUser' => $user->idUser,
                'idService' => $validated['idService'] ?? null,
                'matricule' => 'GER-'.str_pad((string) $user->idUser, 5, '0', STR_PAD_LEFT),
            ]),
            'prescripteur' => $this->createPrescripteur($user, $validated['specialite'] ?? null, $validated['idService'] ?? null),
            'administrateur' => Administrateur::create(['idUser' => $user->idUser]),
            default => null,
        };

        return response()->json([
            'data' => new UtilisateurResource($user),
            'message' => 'Utilisateur créé.',
        ], 201);
    }

    public function show(int $id): JsonResponse
    {
        $user = User::with([
            'patient.dossierPatient',
            'gerant.service',
            'gerant.prescripteur',
            'administrateur',
        ])->findOrFail($id);

        return response()->json([
            'data' => new UtilisateurResource($user),
        ]);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $user = User::findOrFail($id);

        $validated = $request->validate([
            'nom' => ['sometimes', 'string', 'max:100'],
            'prenom' => ['sometimes', 'string', 'max:100'],
            'email' => ['sometimes', 'email', 'unique:users,email,'.$id.',idUser'],
            'telephone' => ['sometimes', 'string', 'unique:users,telephone,'.$id.',idUser'],
            'sexe' => ['sometimes', 'in:M,F'],
            'role' => ['sometimes', 'in:patient,gerant,prescripteur,administrateur'],
            'statut' => ['sometimes', 'in:actif,inactif,suspendu'],
        ]);

        if ($request->password) {
            $request->validate(['password' => ['string', 'min:8']]);
            $validated['password'] = $request->password;
        }

        $user->update($validated);

        return response()->json([
            'data' => new UtilisateurResource($user),
            'message' => 'Utilisateur mis à jour.',
        ]);
    }

    public function suspendre(int $id): JsonResponse
    {
        $user = User::findOrFail($id);

        $nouveauStatut = $user->statut === 'suspendu' ? 'actif' : 'suspendu';
        $user->update(['statut' => $nouveauStatut]);

        return response()->json([
            'data' => new UtilisateurResource($user),
            'message' => $nouveauStatut === 'suspendu' ? 'Compte suspendu.' : 'Compte réactivé.',
        ]);
    }

    public function resetPassword(int $id): JsonResponse
    {
        $user = User::findOrFail($id);

        $tempPassword = Str::random(12);
        $user->update(['password' => Hash::make($tempPassword)]);

        return response()->json([
            'message' => 'Mot de passe réinitialisé.',
            'temporary_password' => $tempPassword,
        ]);
    }

    public function destroy(int $id): JsonResponse
    {
        $user = User::findOrFail($id);
        $user->update(['statut' => 'inactif']);

        return response()->json(['message' => 'Utilisateur désactivé.']);
    }

    private function createPrescripteur(User $user, ?string $specialite = null, ?int $idService = null): void
    {
        $gerant = Gerant::create([
            'idUser' => $user->idUser,
            'idService' => $idService,
            'matricule' => 'PRS-'.str_pad((string) $user->idUser, 5, '0', STR_PAD_LEFT),
        ]);

        Prescripteur::create([
            'idGerant' => $gerant->idGerant,
            'specialite' => $specialite ?? 'Médecine générale',
        ]);
    }
}
