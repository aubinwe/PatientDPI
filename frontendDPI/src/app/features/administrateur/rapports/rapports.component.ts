import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { ApiService } from '../../../core/services/api.service';

interface AdminStats {
  usersParRole: Record<string, number>;
  totalServices: number;
  totalStructures: number;
  totalPatients: number;
  totalAdmissions: number;
  totalReferences: number;
}

@Component({
  selector: 'app-rapports',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title">Rapports et statistiques</h1>
        <p class="page-subtitle">Indicateurs de gestion hospitalière</p>
      </div>
    </div>

    @if (loading) {
      <div class="loading-state"><i class="fas fa-spinner"></i> Chargement...</div>
    } @else if (error) {
      <div class="error-state"><i class="fas fa-exclamation-circle"></i> Erreur de chargement</div>
    } @else {
      <!-- Stats cards row -->
      <div class="card-grid" style="margin-bottom:28px">
        <div class="stat-card">
          <div class="stat-card-icon icon-green"><i class="fas fa-hospital"></i></div>
          <div class="stat-card-body">
            <div class="stat-card-value">{{ stats?.totalStructures ?? 0 }}</div>
            <div class="stat-card-label">Structures sanitaires</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-card-icon icon-blue"><i class="fas fa-stethoscope"></i></div>
          <div class="stat-card-body">
            <div class="stat-card-value">{{ stats?.totalServices ?? 0 }}</div>
            <div class="stat-card-label">Services</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-card-icon icon-orange"><i class="fas fa-users"></i></div>
          <div class="stat-card-body">
            <div class="stat-card-value">{{ stats?.totalPatients ?? 0 }}</div>
            <div class="stat-card-label">Patients enregistrés</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-card-icon icon-red"><i class="fas fa-procedures"></i></div>
          <div class="stat-card-body">
            <div class="stat-card-value">{{ stats?.totalAdmissions ?? 0 }}</div>
            <div class="stat-card-label">Hospitalisations</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-card-icon icon-purple"><i class="fas fa-ambulance"></i></div>
          <div class="stat-card-body">
            <div class="stat-card-value">{{ stats?.totalReferences ?? 0 }}</div>
            <div class="stat-card-label">Références</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-card-icon icon-gray"><i class="fas fa-user-shield"></i></div>
          <div class="stat-card-body">
            <div class="stat-card-value">{{ totalUsers }}</div>
            <div class="stat-card-label">Utilisateurs système</div>
            <div class="stat-card-subtitle">{{ usersByRole }}</div>
          </div>
        </div>
      </div>

      <!-- Rapport cards -->
      <h3 style="font-size:16px;font-weight:600;margin:0 0 16px;color:var(--text)">Rapports téléchargeables</h3>
      <div class="card-grid">
        <div class="card" style="cursor:pointer" (click)="generateReport('mensuel')">
          <div class="card-body" style="text-align:center;padding:24px">
            <i class="fas fa-file-pdf" style="font-size:36px;color:var(--danger);margin-bottom:12px"></i>
            <h3 style="font-size:16px;margin:0 0 4px">Rapport mensuel</h3>
            <p style="font-size:13px;color:var(--text-muted);margin:0">Admissions, sorties, références</p>
          </div>
        </div>
        <div class="card" style="cursor:pointer" (click)="generateReport('structures')">
          <div class="card-body" style="text-align:center;padding:24px">
            <i class="fas fa-chart-bar" style="font-size:36px;color:var(--primary);margin-bottom:12px"></i>
            <h3 style="font-size:16px;margin:0 0 4px">Comparatif structures</h3>
            <p style="font-size:13px;color:var(--text-muted);margin:0">Indicateurs par établissement</p>
          </div>
        </div>
        <div class="card" style="cursor:pointer" (click)="generateReport('global')">
          <div class="card-body" style="text-align:center;padding:24px">
            <i class="fas fa-table" style="font-size:36px;color:var(--info);margin-bottom:12px"></i>
            <h3 style="font-size:16px;margin:0 0 4px">Statistiques globales</h3>
            <p style="font-size:13px;color:var(--text-muted);margin:0">Vue d'ensemble du système</p>
          </div>
        </div>
      </div>

      @if (reportMessage) {
        <div class="alert alert-info" style="margin-top:20px">
          <i class="fas fa-info-circle"></i> {{ reportMessage }}
        </div>
      }
    }
  `,
})
export class RapportsComponent implements OnInit {
  private api = inject(ApiService);

  protected loading = true;
  protected error = false;
  protected stats: AdminStats | null = null;
  protected reportMessage = '';

  ngOnInit(): void {
    this.api.get<{ data: AdminStats }>('admin/dashboard').subscribe({
      next: (res) => { this.stats = res.data; this.loading = false; },
      error: () => { this.error = true; this.loading = false; },
    });
  }

  protected get totalUsers(): number {
    if (!this.stats?.usersParRole) return 0;
    return Object.values(this.stats.usersParRole).reduce((a, b) => a + b, 0);
  }

  protected get usersByRole(): string {
    if (!this.stats?.usersParRole) return '';
    const labels: Record<string, string> = { admin: 'Admin', gerant: 'Gérant', prescripteur: 'Prescripteur', patient: 'Patient' };
    return Object.entries(this.stats.usersParRole)
      .map(([k, v]) => `${labels[k] ?? k}: ${v}`)
      .join(' · ');
  }

  protected generateReport(type: string): void {
    if (type === 'mensuel') {
      this.api.get<{ message: string }>('admin/rapports/mensuel').subscribe({
        next: (res) => { this.reportMessage = res.message + ' (mois en cours)'; setTimeout(() => this.reportMessage = '', 5000); },
        error: () => { this.reportMessage = 'Fonctionnalité en cours de déploiement.'; setTimeout(() => this.reportMessage = '', 5000); },
      });
    } else if (type === 'structures') {
      this.api.get<{ message: string }>('admin/rapports/structures').subscribe({
        next: (res) => { this.reportMessage = res.message; setTimeout(() => this.reportMessage = '', 5000); },
        error: () => { this.reportMessage = 'Fonctionnalité en cours de déploiement.'; setTimeout(() => this.reportMessage = '', 5000); },
      });
    } else {
      this.reportMessage = 'Rapport global : utilisez les statistiques ci-dessus.';
      setTimeout(() => this.reportMessage = '', 5000);
    }
  }
}
