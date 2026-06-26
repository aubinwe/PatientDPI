<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\User;
use Tymon\JWTAuth\JWTAuth;

class JwtService
{
    public function __construct(
        private JWTAuth $jwtAuth,
    ) {}

    public function attempt(array $credentials): ?string
    {
        $token = $this->jwtAuth->attempt($credentials);

        return $token ?: null;
    }

    public function logout(): void
    {
        $this->jwtAuth->logout();
    }

    public function refresh(): string
    {
        return $this->jwtAuth->refresh();
    }

    public function getUser(): ?User
    {
        $user = $this->jwtAuth->user();

        return $user instanceof User ? $user : null;
    }

    public function userFromToken(string $token): ?User
    {
        $user = $this->jwtAuth->setToken($token)->user();

        return $user instanceof User ? $user : null;
    }
}
