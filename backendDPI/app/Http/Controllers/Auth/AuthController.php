<?php

declare(strict_types=1);

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Requests\Auth\RegisterRequest;
use App\Models\Administrateur;
use App\Models\Gerant;
use App\Models\Patient;
use App\Models\Prescripteur;
use App\Models\User;
use App\Services\JwtService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;

class AuthController extends Controller
{
    public function __construct(
        private readonly JwtService $jwtService,
    ) {}

    public function register(RegisterRequest $request): JsonResponse
    {
        $user = User::create([
            'nom' => $request->nom,
            'prenom' => $request->prenom,
            'sexe' => $request->sexe,
            'telephone' => $request->telephone,
            'email' => $request->email,
            'password' => Hash::make($request->password),
            'role' => $request->role ?? 'patient',
            'statut' => 'actif',
        ]);

        match ($user->role) {
            'patient' => Patient::create([
                'idUser' => $user->idUser,
                'lieuNaissance' => $request->lieuNaissance ?? '',
                'dateNaissance' => $request->dateNaissance ?? now(),
            ]),
            'gerant' => Gerant::create(['idUser' => $user->idUser]),
            'prescripteur' => $this->createPrescripteur($user, $request->specialite, $request->idService),
            'administrateur' => Administrateur::create(['idUser' => $user->idUser]),
            default => null,
        };

        $token = $this->jwtService->attempt($request->only('email', 'password'));

        return response()->json([
            'access_token' => $token,
            'user' => [
                'idUser' => $user->idUser,
                'nom' => $user->nom,
                'prenom' => $user->prenom,
                'role' => $user->role,
            ],
            'message' => 'Inscription réussie.',
        ], 201);
    }

    public function login(LoginRequest $request): JsonResponse
    {
        $token = $this->jwtService->attempt($request->only('email', 'password'));

        if ($token === null) {
            return response()->json(['message' => 'Email ou mot de passe incorrect.'], 401);
        }

        $user = auth()->user();

        if ($user === null) {
            return response()->json(['message' => 'Erreur d\'authentification.'], 500);
        }

        if ($user->statut === 'inactif' || $user->statut === 'suspendu') {
            $this->jwtService->logout();

            return response()->json(['message' => 'Compte désactivé. Contactez l\'administrateur.'], 403);
        }

        $user->update(['derniere_connexion' => now()]);

        return response()->json([
            'access_token' => $token,
            'user' => [
                'idUser' => $user->idUser,
                'nom' => $user->nom,
                'prenom' => $user->prenom,
                'role' => $user->role,
            ],
            'message' => 'Connexion réussie.',
        ]);
    }

    public function logout(): JsonResponse
    {
        $this->jwtService->logout();

        return response()->json(['message' => 'Déconnexion réussie.']);
    }

    public function refresh(): JsonResponse
    {
        try {
            $newToken = $this->jwtService->refresh();
        } catch (\Exception $e) {
            return response()->json(['message' => 'Impossible de rafraîchir le token.'], 401);
        }

        return response()->json([
            'access_token' => $newToken,
            'message' => 'Token rafraîchi.',
        ]);
    }

    public function me(): JsonResponse
    {
        $user = auth()->user();

        if ($user === null) {
            return response()->json(['message' => 'Non authentifié.'], 401);
        }

        return response()->json([
            'data' => [
                'idUser' => $user->idUser,
                'nom' => $user->nom,
                'prenom' => $user->prenom,
                'sexe' => $user->sexe,
                'telephone' => $user->telephone,
                'email' => $user->email,
                'role' => $user->role,
                'statut' => $user->statut,
            ],
        ]);
    }

    public function forgotPassword(Request $request): JsonResponse
    {
        $request->validate(['email' => ['required', 'email', 'exists:users,email']]);

        $status = Password::sendResetLink($request->only('email'));

        return $status === Password::RESET_LINK_SENT
            ? response()->json(['message' => 'Lien de réinitialisation envoyé.'])
            : response()->json(['message' => 'Erreur lors de l\'envoi.'], 500);
    }

    public function resetPassword(Request $request): JsonResponse
    {
        $request->validate([
            'token' => ['required'],
            'email' => ['required', 'email'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        $status = Password::reset(
            $request->only('email', 'password', 'password_confirmation', 'token'),
            function (User $user, string $password): void {
                $user->forceFill(['password' => Hash::make($password)])->save();
                $user->setRememberToken(Str::random(60));
            }
        );

        return $status === Password::PASSWORD_RESET
            ? response()->json(['message' => 'Mot de passe réinitialisé.'])
            : response()->json(['message' => 'Token invalide ou expiré.'], 400);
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
