import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './landing.component.html',
  styleUrl: './landing.component.css'
})
export class LandingComponent {
  protected readonly features = [
    { icon: 'fa-folder-medical', title: 'Dossier Patient Informatisé', desc: 'Centralisation de toutes les données patients — antécédents, consultations, hospitalisations, documents.' },
    { icon: 'fa-share-alt', title: 'Référence & Contre-Référence', desc: 'Circuit fluide entre CSPS, CMA, CHR et CHU avec traçabilité complète.' },
    { icon: 'fa-file-prescription', title: 'Prescriptions & Ordonnances', desc: 'Gestion numérique des prescriptions, ordonnances et actes médicaux.' },
    { icon: 'fa-chart-line', title: 'Indicateurs & Rapports', desc: 'Tableaux de bord dynamiques pour le pilotage des établissements.' },
    { icon: 'fa-shield-alt', title: 'Sécurité & Audit', desc: 'Traçabilité de toutes les actions, authentification JWT et gestion des rôles.' },
    { icon: 'fa-mobile-alt', title: 'Accessible partout', desc: 'Interface web responsive adaptée aux postes de soins et administrations.' },
  ];

  protected readonly stats = [
    { value: '17', label: 'Régions sanitaires' },
    { value: '45+', label: 'Provinces couvertes' },
    { value: '4', label: 'Niveaux de soins' },
    { value: '24/7', label: 'Disponibilité' },
  ];
}
