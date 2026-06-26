<?php

use App\Models\User;
use Illuminate\Support\Facades\Hash;

test('login returns token and user payload', function (): void {
    $user = User::factory()->create([
        'nom' => 'Kone',
        'prenom' => 'Awa',
        'telephone' => '70123456',
        'email' => 'awa.kone@example.com',
        'password' => Hash::make('password123'),
        'role' => 'gerant',
    ]);

    $response = $this->postJson('/api/auth/login', [
        'email' => $user->email,
        'password' => 'password123',
    ]);

    $response->assertOk();
    $response->assertJsonStructure([
        'access_token',
        'token_type',
        'user' => [
            'idUser',
            'nom',
            'prenom',
            'sexe',
            'telephone',
            'email',
            'role',
        ],
    ]);

    expect($user->fresh()->jwt_token)->not->toBeNull();
});

test('logout clears the stored token', function (): void {
    $token = 'demo-token-for-test';
    $user = User::factory()->create([
        'nom' => 'Traore',
        'prenom' => 'Mariam',
        'telephone' => '70987654',
        'email' => 'mariam.traore@example.com',
        'password' => Hash::make('password123'),
        'role' => 'prescripteur',
        'jwt_token' => hash('sha256', $token),
    ]);

    $this->withHeader('Authorization', 'Bearer '.$token)
        ->postJson('/api/auth/logout')
        ->assertOk();

    expect($user->fresh()->jwt_token)->toBeNull();
});

test('protected route rejects missing token', function (): void {
    $this->getJson('/api/auth/me')->assertUnauthorized();
});
