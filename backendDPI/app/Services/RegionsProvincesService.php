<?php

declare(strict_types=1);

namespace App\Services;

class RegionsProvincesService
{
    private const REGIONS = [
        'Boucle du Mouhoun' => ['Sourou', 'Kossi', 'Nayala', 'Mouhoun', 'Balé', 'Banwa'],
        'Hauts-Bassins' => ['Houet', 'Kénédougou', 'Tuy'],
        'Cascades' => ['Comoé', 'Léraba'],
        'Sud-Ouest' => ['Bougouriba', 'Ioba', 'Noumbiel', 'Poni'],
        'Nord' => ['Loroum', 'Passoré', 'Yatenga', 'Zondoma'],
        'Centre-Ouest' => ['Boulkiemdé', 'Sanguié', 'Sissili', 'Ziro'],
        'Sahel' => ['Oudalan', 'Séno', 'Yagha', 'Soum'],
        'Centre-Nord' => ['Bam', 'Namentenga', 'Sanmatenga'],
        'Plateau-Central' => ['Bazèga', 'Ganzourgou', 'Kourwéogo', 'Oubritenga'],
        'Centre' => ['Kadiogo'],
        'Centre-Sud' => ['Bazèga', 'Nahouri', 'Zoundwéogo'],
        'Centre-Est' => ['Boulgou', 'Koulpélogo', 'Kourittenga'],
        'Est' => ['Gnagna', 'Gourma', 'Komondjari', 'Kompienga', 'Tapoa'],
    ];

    private const CHEFS_LIEUX = [
        'Boucle du Mouhoun' => 'Dédougou',
        'Hauts-Bassins' => 'Bobo-Dioulasso',
        'Cascades' => 'Banfora',
        'Sud-Ouest' => 'Gaoua',
        'Nord' => 'Ouahigouya',
        'Centre-Ouest' => 'Koudougou',
        'Sahel' => 'Dori',
        'Centre-Nord' => 'Kaya',
        'Plateau-Central' => 'Ziniaré',
        'Centre' => 'Ouagadougou',
        'Centre-Sud' => 'Manga',
        'Centre-Est' => 'Tenkodogo',
        'Est' => 'Fada N\'Gourma',
    ];

    public function getRegions(): array
    {
        return array_keys(self::REGIONS);
    }

    public function getProvinces(string $region): array
    {
        return self::REGIONS[$region] ?? [];
    }

    public function getAll(): array
    {
        $data = [];
        foreach (self::REGIONS as $region => $provinces) {
            $data[] = [
                'region' => $region,
                'chefLieu' => self::CHEFS_LIEUX[$region] ?? '',
                'provinces' => $provinces,
            ];
        }

        return $data;
    }

    public function getChefLieu(string $region): string
    {
        return self::CHEFS_LIEUX[$region] ?? '';
    }
}
