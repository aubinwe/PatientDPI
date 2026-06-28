import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { ApiService } from '../../../core/services/api.service';

interface PrescripteurItem {
  idPrescripteur: number;
  specialite: string;
  disponibilite: string;
  nom: string;
  prenom: string;
  email: string;
  telephone: string;
}

@Component({
  selector: 'app-gerant-prescripteurs',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="page-header">
      <div>
        <h2 class="page-title">Prescripteurs du Service</h2>
        <p class="page-subtitle">Disponibilité des prescripteurs avant affectation/admission</p>
      </div>
    </div>

    @if (loading) {
      <div class="loading-state"><i class="fas fa-spinner fa-spin"></i> Chargement...</div>
    } @else if (error) {
      <div class="error-state">
        <i class="fas fa-exclamation-triangle"></i>
        <p>{{ error }}</p>
        <button class="btn btn-primary" (click)="loadPrescripteurs()">Réessayer</button>
      </div>
    } @else {
      <!-- Summary badges -->
      <div class="summary-bar">
        <span class="summary-badge badge-disponible">
          <i class="fas fa-circle"></i> {{ countByStatus('disponible') }} Disponible(s)
        </span>
        <span class="summary-badge badge-occupe">
          <i class="fas fa-circle"></i> {{ countByStatus('occupe') }} Occupé(s)
        </span>
        <span class="summary-badge badge-absent">
          <i class="fas fa-circle"></i> {{ countByStatus('absent') }} Absent(s)
        </span>
      </div>

      <div class="prescripteur-grid">
        @for (p of prescripteurs; track p.idPrescripteur) {
          <div class="prescripteur-card" [class]="'disponibilite-' + p.disponibilite">
            <div class="card-header">
              <div class="avatar" [class]="'avatar-' + p.disponibilite">
                <i class="fas fa-user-md"></i>
              </div>
              <div class="status-badge" [class]="'badge-' + p.disponibilite">
                {{ formatDisponibilite(p.disponibilite) }}
              </div>
            </div>
            <div class="card-body">
              <h3 class="prescripteur-name">Dr. {{ p.prenom }} {{ p.nom }}</h3>
              <p class="prescripteur-specialite">{{ p.specialite }}</p>
              <div class="info-row">
                <i class="fas fa-envelope"></i>
                <span>{{ p.email }}</span>
              </div>
              <div class="info-row">
                <i class="fas fa-phone"></i>
                <span>{{ p.telephone }}</span>
              </div>
            </div>
          </div>
        }
        @if (prescripteurs.length === 0) {
          <div class="empty-state">
            <i class="fas fa-user-md"></i>
            <p>Aucun prescripteur dans ce service.</p>
          </div>
        }
      </div>
    }
  `,
  styles: [`
    .summary-bar {
      display: flex;
      gap: 1rem;
      margin-bottom: 1.25rem;
    }
    .summary-badge {
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      padding: 0.4rem 1rem;
      border-radius: 20px;
      font-size: 0.8rem;
      font-weight: 600;
    }
    .summary-badge i { font-size: 0.5rem; }
    .summary-badge.badge-disponible { background: #d1fae5; color: #065f46; }
    .summary-badge.badge-occupe { background: #fef3c7; color: #92400e; }
    .summary-badge.badge-absent { background: #fee2e2; color: #991b1b; }

    .prescripteur-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
      gap: 1.25rem;
    }
    .prescripteur-card {
      background: white;
      border-radius: 12px;
      border: 1px solid #e2e8f0;
      overflow: hidden;
      transition: all 0.2s;
    }
    .prescripteur-card:hover {
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
      transform: translateY(-2px);
    }
    .prescripteur-card.disponibilite-disponible { border-top: 3px solid #10b981; }
    .prescripteur-card.disponibilite-occupe { border-top: 3px solid #f59e0b; }
    .prescripteur-card.disponibilite-absent { border-top: 3px solid #ef4444; }

    .card-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 1rem 1.25rem 0;
    }
    .avatar {
      width: 48px;
      height: 48px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.2rem;
      color: white;
    }
    .avatar-disponible { background: #10b981; }
    .avatar-occupe { background: #f59e0b; }
    .avatar-absent { background: #ef4444; }

    .status-badge {
      padding: 0.25rem 0.75rem;
      border-radius: 20px;
      font-size: 0.75rem;
      font-weight: 600;
      text-transform: uppercase;
    }
    .badge-disponible { background: #d1fae5; color: #065f46; }
    .badge-occupe { background: #fef3c7; color: #92400e; }
    .badge-absent { background: #fee2e2; color: #991b1b; }

    .card-body {
      padding: 0.75rem 1.25rem 1.25rem;
    }
    .prescripteur-name {
      margin: 0;
      font-size: 1.1rem;
      font-weight: 600;
      color: #1e293b;
    }
    .prescripteur-specialite {
      margin: 0.25rem 0 0.75rem;
      font-size: 0.85rem;
      color: #64748b;
    }
    .info-row {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      margin-bottom: 0.4rem;
      font-size: 0.82rem;
      color: #475569;
    }
    .info-row i {
      width: 16px;
      color: #94a3b8;
    }

    .empty-state {
      grid-column: 1 / -1;
      text-align: center;
      padding: 3rem;
      color: #94a3b8;
    }
    .empty-state i {
      font-size: 3rem;
      margin-bottom: 1rem;
      display: block;
    }
  `]
})
export class GerantPrescripteursComponent implements OnInit {
  private api = inject(ApiService);

  loading = true;
  error = '';
  prescripteurs: PrescripteurItem[] = [];

  ngOnInit(): void {
    this.loadPrescripteurs();
  }

  loadPrescripteurs(): void {
    this.loading = true;
    this.error = '';
    this.api.get<{ data: PrescripteurItem[] }>('gerant/mes-prescripteurs').subscribe({
      next: (res) => {
        this.prescripteurs = res.data ?? [];
        this.loading = false;
      },
      error: () => {
        this.error = 'Erreur lors du chargement des prescripteurs.';
        this.loading = false;
      }
    });
  }

  countByStatus(status: string): number {
    return this.prescripteurs.filter(p => p.disponibilite === status).length;
  }

  formatDisponibilite(d: string): string {
    const map: Record<string, string> = {
      disponible: 'Disponible',
      occupe: 'Occupé',
      absent: 'Absent',
    };
    return map[d] ?? d;
  }
}
