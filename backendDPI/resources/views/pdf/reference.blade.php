<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: DejaVu Sans, sans-serif; font-size: 11px; color: #1a1a1a; padding: 25px 30px; }

        .header-officiel { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 6px; }
        .header-gauche { text-align: left; flex: 1; }
        .header-gauche .ministere { font-size: 10px; color: #555; text-transform: uppercase; letter-spacing: 0.5px; }
        .header-gauche .pays { font-size: 13px; font-weight: bold; color: #166534; text-transform: uppercase; margin-top: 2px; }
        .header-droite { text-align: right; flex: 1; }
        .header-droite .devise { font-size: 9px; font-style: italic; color: #991b1b; text-transform: uppercase; letter-spacing: 0.3px; }

        .logo-zone { text-align: center; margin: 10px 0 4px 0; }
        .logo-placeholder { display: inline-block; width: 60px; height: 60px; border: 2px solid #166534; border-radius: 50%; line-height: 60px; text-align: center; font-size: 20px; color: #166534; font-weight: bold; }
        .logo-texte { font-size: 8px; color: #666; margin-top: 2px; text-transform: uppercase; }

        .titre-zone { text-align: center; margin: 10px 0 4px 0; border-top: 2px solid #166534; border-bottom: 2px solid #166534; padding: 6px 0; }
        .titre-zone h1 { font-size: 16px; color: #166534; text-transform: uppercase; letter-spacing: 1px; }
        .titre-zone .ref { font-size: 10px; color: #555; margin-top: 2px; }

        .infos-bas { display: flex; justify-content: space-between; font-size: 10px; color: #333; margin-top: 6px; padding-top: 6px; border-top: 1px solid #ccc; }
        .infos-bas .left { text-align: left; }
        .infos-bas .right { text-align: right; }

        .section { margin-bottom: 14px; }
        .section-title { font-size: 11px; font-weight: bold; color: #166534; border-bottom: 1px solid #d1d5db; padding-bottom: 3px; margin-bottom: 6px; text-transform: uppercase; }
        .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 3px 20px; }
        .info-row { margin-bottom: 2px; }
        .info-row strong { display: inline-block; width: 120px; font-size: 10px; }
        .info-row span { font-size: 10px; }

        .statut-badge { display: inline-block; padding: 2px 8px; border-radius: 3px; font-size: 9px; font-weight: bold; text-transform: uppercase; }
        .statut-en_attente { background: #fef3c7; color: #92400e; }
        .statut-acceptee { background: #d1fae5; color: #065f46; }
        .statut-refusee { background: #fee2e2; color: #991b1b; }
        .statut-traitee { background: #dbeafe; color: #1e40af; }

        .description-box { background: #f9fafb; border: 1px solid #d1d5db; border-radius: 4px; padding: 8px 10px; margin-top: 6px; font-size: 10px; line-height: 1.4; }

        .signature-area { margin-top: 30px; display: flex; justify-content: space-between; }
        .signature-block { text-align: center; width: 200px; }
        .signature-line { border-top: 1px solid #333; margin-top: 45px; padding-top: 4px; font-size: 10px; }

        .footer { margin-top: 20px; text-align: center; font-size: 8px; color: #999; border-top: 1px solid #e5e7eb; padding-top: 6px; }
    </style>
</head>
<body>

    <div class="header-officiel">
        <div class="header-gauche">
            <div class="ministere">Ministère de la Santé</div>
            <div class="pays">Burkina Faso</div>
        </div>
        <div class="header-droite">
            <div class="devise">La Patrie ou la Mort, nous Vaincrons</div>
        </div>
    </div>

    <div class="logo-zone">
        <img src="data:image/jpeg;base64,{{ base64_encode(file_get_contents(public_path('logo-ministere.jpg'))) }}" style="width: 80px; height: auto; margin-bottom: 4px;" />
        <div class="logo-texte">République du Burkina Faso</div>
    </div>

    <div class="titre-zone">
        <h1>Fiche de Référence</h1>
        <div class="ref">N° {{ $reference->numeroReference ?? '—' }}</div>
    </div>

    <div class="infos-bas">
        <div class="left">
            @if($structure)
                <strong>Structure :</strong> {{ $structure->nomSanitaire }}<br>
            @endif
            @if($service)
                <strong>Service :</strong> {{ $service->nomService }}
            @endif
        </div>
        <div class="right">
            <strong>Date :</strong> {{ $reference->created_at ? $reference->created_at->format('d/m/Y') : '—' }}
            @if($structure && $structure->region)
                <br><strong>Région :</strong> {{ $structure->region }}
            @endif
        </div>
    </div>

    {{-- ── Statut ── --}}
    <div class="section" style="margin-top:14px;">
        <div class="section-title">Statut</div>
        <div class="info-row">
            <strong>Statut :</strong>
            <span class="statut-badge statut-{{ $reference->statut }}">{{ ucfirst(str_replace('_', ' ', $reference->statut)) }}</span>
        </div>
        <div class="info-row">
            <strong>Urgence :</strong>
            <span>{{ ucfirst(str_replace('_', ' ', $reference->niveauUrgence ?? '')) }}</span>
        </div>
        <div class="info-row">
            <strong>Type :</strong>
            <span>{{ ucfirst(str_replace('_', ' ', $reference->type ?? '')) }}</span>
        </div>
    </div>

    {{-- ── Patient ── --}}
    <div class="section">
        <div class="section-title">Patient</div>
        <div class="info-grid">
            <div class="info-row"><strong>Nom complet :</strong> <span>{{ $user->nom ?? '' }} {{ $user->prenom ?? '' }}</span></div>
            <div class="info-row"><strong>Téléphone :</strong> <span>{{ ($user->telephone ?? '') ?: '—' }}</span></div>
            <div class="info-row"><strong>N° dossier :</strong> <span>{{ $dossier->numeroDossier ?? '—' }}</span></div>
            <div class="info-row"><strong>Groupe sanguin :</strong> <span>{{ ($patient->groupeSanguin ?? '') ?: '—' }}</span></div>
        </div>
    </div>

    {{-- ── Structures ── --}}
    <div class="section">
        <div class="section-title">Structures</div>
        <div class="info-grid">
            <div class="info-row"><strong>Structure départ :</strong> <span>{{ $reference->structureDepart ?? '—' }}</span></div>
            <div class="info-row"><strong>Structure destination :</strong> <span>{{ $reference->structureDestination ?? '—' }}</span></div>
        </div>
    </div>

    {{-- ── Description / Motif ── --}}
    <div class="section">
        <div class="section-title">Description / Motif de la référence</div>
        <div class="description-box">{{ $reference->descriptionRef ?: 'Aucune description' }}</div>
    </div>

    @if($reference->motifRefus)
    <div class="section">
        <div class="section-title">Motif de refus</div>
        <div class="description-box" style="background:#fef2f2;border-color:#fca5a5;">{{ $reference->motifRefus }}</div>
    </div>
    @endif

    @if($reference->dateDecision)
    <div class="section">
        <div class="info-row"><strong>Date de décision :</strong> <span>{{ $reference->dateDecision->format('d/m/Y à H:i') }}</span></div>
    </div>
    @endif

    {{-- ── Signature ── --}}
    <div class="signature-area">
        <div class="signature-block">
            <div class="signature-line">
                Dr. {{ $prescripteur->prenom ?? '' }} {{ $prescripteur->nom ?? '' }}<br>
                <span style="font-size:9px;color:#666;">Signature et cachet</span>
            </div>
        </div>
    </div>

    <div class="footer">
        Document généré le {{ now()->format('d/m/Y à H:i') }} &mdash; Système PatientDPI &mdash; Ministère de la Santé du Burkina Faso
    </div>

</body>
</html>
