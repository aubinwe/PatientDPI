import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ApiService } from '../../../core/services/api.service';

interface DossierPatient {
  informations_personnelles: {
    nom: string;
    prenom: string;
    date_naissance: string;
    sexe: string;
    telephone: string;
    adresse: string;
  };
  antecedents: Array<{ type: string; description: string; date: string }>;
  consultations: Array<{ date: string; motif: string; diagnostic: string; medecin: string }>;
}

@Component({
  selector: 'app-dossier',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './dossier.component.html',
  styleUrl: './dossier.component.css'
})
export class DossierComponent implements OnInit {
  private readonly apiService = inject(ApiService);

  protected loading = true;
  protected error = false;
  protected dossier: DossierPatient | null = null;

  ngOnInit(): void {
    this.apiService.get<DossierPatient>('patient/dossier').subscribe({
      next: (data) => {
        this.dossier = data;
        this.loading = false;
      },
      error: () => {
        this.error = true;
        this.loading = false;
      }
    });
  }
}
