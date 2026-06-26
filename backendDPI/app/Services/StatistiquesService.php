<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\Hospitalisation;
use App\Models\Patient;
use App\Models\Reference;
use App\Models\Service;
use App\Models\StructureSanitaire;
use App\Models\User;

class StatistiquesService
{
    public function statistiquesGlobales(): array
    {
        $usersParRole = User::query()
            ->selectRaw('role, count(*) as total')
            ->groupBy('role')
            ->pluck('total', 'role')
            ->toArray();

        return [
            'usersParRole' => $usersParRole,
            'totalServices' => Service::count(),
            'totalStructures' => StructureSanitaire::count(),
            'totalPatients' => Patient::count(),
            'totalAdmissions' => Hospitalisation::count(),
            'totalReferences' => Reference::count(),
        ];
    }
}
