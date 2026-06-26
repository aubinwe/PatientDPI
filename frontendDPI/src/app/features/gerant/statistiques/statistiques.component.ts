import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { ApiService } from '../../../core/services/api.service';

interface StatsData {
  patientsEnAttente: number;
  admissionsDuJour: number;
  referencesRecues: number;
  patientsAffectes: number;
  dossiersCrees: number;
  referencesTraitees: number;
}

@Component({
  selector: 'app-statistiques',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title">Statistiques du service</h1>
        <p class="page-subtitle">Indicateurs clés de performance</p>
      </div>
    </div>

    @if (loading) {
      <div class="loading-state"><i class="fas fa-spinner"></i> Chargement...</div>
    } @else {
      <div class="card-grid">
        <div class="stat-card">
          <div class="stat-card-icon icon-blue"><i class="fas fa-door-open"></i></div>
          <div class="stat-card-body">
            <div class="stat-card-value">{{ data?.admissionsDuJour ?? 0 }}</div>
            <div class="stat-card-label">Admissions du jour</div>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-card-icon icon-green"><i class="fas fa-check-circle"></i></div>
          <div class="stat-card-body">
            <div class="stat-card-value">{{ data?.referencesTraitees ?? 0 }}</div>
            <div class="stat-card-label">Références traitées</div>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-card-icon icon-orange"><i class="fas fa-exchange-alt"></i></div>
          <div class="stat-card-body">
            <div class="stat-card-value">{{ data?.referencesRecues ?? 0 }}</div>
            <div class="stat-card-label">Références en attente</div>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-card-icon icon-red"><i class="fas fa-users"></i></div>
          <div class="stat-card-body">
            <div class="stat-card-value">{{ data?.patientsEnAttente ?? 0 }}</div>
            <div class="stat-card-label">Patients en attente</div>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-card-icon icon-purple"><i class="fas fa-folder-open"></i></div>
          <div class="stat-card-body">
            <div class="stat-card-value">{{ data?.dossiersCrees ?? 0 }}</div>
            <div class="stat-card-label">Dossiers créés ce mois</div>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-card-icon icon-gray"><i class="fas fa-user-md"></i></div>
          <div class="stat-card-body">
            <div class="stat-card-value">{{ data?.patientsAffectes ?? 0 }}</div>
            <div class="stat-card-label">Patients affectés</div>
          </div>
        </div>
      </div>
    }
  `,
})
export class StatistiquesComponent implements OnInit {
  private api = inject(ApiService);
  loading = true;
  data: StatsData | null = null;

  ngOnInit(): void {
    this.api.get<{ data: StatsData }>('gerant/statistiques').subscribe({
      next: (res) => { this.data = res.data; this.loading = false; },
      error: () => this.loading = false,
    });
  }
}
