import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../../core/services/api.service';

interface AuditLog {
  idLog: number;
  idUser: number | null;
  action: string;
  table_concernee: string;
  id_enregistrement: number | null;
  ancienne_valeur: Record<string, unknown> | null;
  nouvelle_valeur: Record<string, unknown> | null;
  ip_address: string;
  created_at: string;
  user: { idUser: number; nom: string; prenom: string; email: string; role: string } | null;
}

interface AuditResponse {
  data: AuditLog[];
  meta: { current_page: number; last_page: number; per_page: number; total: number };
}

const ACTION_LABELS: Record<string, string> = {
  CREATE: 'Création',
  UPDATE: 'Modification',
  DELETE: 'Suppression',
  LOGIN: 'Connexion',
  VIEW: 'Consultation',
};

@Component({
  selector: 'app-audit',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title">Journal d'audit</h1>
        <p class="page-subtitle">Traçabilité de toutes les actions système</p>
      </div>
    </div>

    <!-- Filters -->
    <div class="card" style="margin-bottom:20px">
      <div class="form-row-4">
        <div class="form-group" style="margin:0">
          <label class="form-label">Action</label>
          <select class="form-select" [(ngModel)]="filterAction" (change)="applyFilters()">
            <option value="">Toutes</option>
            <option value="CREATE">Création</option>
            <option value="UPDATE">Modification</option>
            <option value="DELETE">Suppression</option>
            <option value="LOGIN">Connexion</option>
            <option value="VIEW">Consultation</option>
          </select>
        </div>
        <div class="form-group" style="margin:0">
          <label class="form-label">Table</label>
          <input class="form-input" [(ngModel)]="filterTable" (input)="applyFilters()" placeholder="Ex: users">
        </div>
        <div class="form-group" style="margin:0">
          <label class="form-label">Date début</label>
          <input type="date" class="form-input" [(ngModel)]="filterDateDebut" (change)="applyFilters()">
        </div>
        <div class="form-group" style="margin:0">
          <label class="form-label">Date fin</label>
          <input type="date" class="form-input" [(ngModel)]="filterDateFin" (change)="applyFilters()">
        </div>
      </div>
    </div>

    @if (loading) {
      <div class="loading-state"><i class="fas fa-spinner"></i> Chargement...</div>
    } @else if (error) {
      <div class="error-state"><i class="fas fa-exclamation-circle"></i> Erreur de chargement</div>
    } @else {
      <div class="data-table-wrapper">
        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Action</th>
                <th>Table</th>
                <th>Enregistrement</th>
                <th>Utilisateur</th>
                <th>IP</th>
              </tr>
            </thead>
            <tbody>
              @for (log of logs; track log.idLog) {
                <tr>
                  <td>{{ log.created_at | date:'short' }}</td>
                  <td><span class="status-badge" [class.status-en_cours]="log.action === 'VIEW'"
                            [class.status-terminee]="log.action === 'CREATE'"
                            [class.status-en_attente]="log.action === 'UPDATE'"
                            [class.status-refusee]="log.action === 'DELETE'"
                            [class.status-acceptee]="log.action === 'LOGIN'">{{ actionLabel(log.action) }}</span></td>
                  <td><code>{{ log.table_concernee }}</code></td>
                  <td>{{ log.id_enregistrement ?? '—' }}</td>
                  <td>{{ log.user ? (log.user.nom + ' ' + log.user.prenom) : 'Système' }}</td>
                  <td><small>{{ log.ip_address }}</small></td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="6" class="empty-state">
                    <i class="fas fa-history"></i>
                    <p>Aucun log d'audit trouvé.</p>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        @if (totalPages > 1) {
          <div class="pagination">
            <div class="pagination-info">
              Page {{ currentPage }} / {{ totalPages }} ({{ totalItems }} entrées)
            </div>
            <div class="pagination-btns">
              <button class="pagination-btn" [disabled]="currentPage <= 1" (click)="goToPage(currentPage - 1)">
                <i class="fas fa-chevron-left"></i>
              </button>
              @for (p of pages; track p) {
                <button class="pagination-btn" [class.active]="p === currentPage" (click)="goToPage(p)">
                  {{ p }}
                </button>
              }
              <button class="pagination-btn" [disabled]="currentPage >= totalPages" (click)="goToPage(currentPage + 1)">
                <i class="fas fa-chevron-right"></i>
              </button>
            </div>
          </div>
        }
      </div>
    }
  `,
})
export class AuditComponent implements OnInit {
  private api = inject(ApiService);

  protected loading = true;
  protected error = false;
  protected logs: AuditLog[] = [];

  protected filterAction = '';
  protected filterTable = '';
  protected filterDateDebut = '';
  protected filterDateFin = '';

  protected currentPage = 1;
  protected totalPages = 1;
  protected totalItems = 0;
  protected perPage = 25;

  ngOnInit(): void {
    this.loadLogs();
  }

  protected applyFilters(): void {
    this.currentPage = 1;
    this.loadLogs();
  }

  private buildParams(): string {
    const params = new URLSearchParams();
    params.set('per_page', String(this.perPage));
    params.set('page', String(this.currentPage));
    if (this.filterAction) params.set('action', this.filterAction);
    if (this.filterTable) params.set('table', this.filterTable);
    if (this.filterDateDebut) params.set('date_debut', this.filterDateDebut);
    if (this.filterDateFin) params.set('date_fin', this.filterDateFin);
    return params.toString();
  }

  private loadLogs(): void {
    this.loading = true;
    this.error = false;
    this.api.get<AuditResponse>(`admin/audit?${this.buildParams()}`).subscribe({
      next: (res) => {
        this.logs = res.data ?? [];
        this.currentPage = res.meta?.current_page ?? 1;
        this.totalPages = res.meta?.last_page ?? 1;
        this.totalItems = res.meta?.total ?? 0;
        this.loading = false;
      },
      error: () => { this.error = true; this.loading = false; },
    });
  }

  protected get pages(): number[] {
    const p: number[] = [];
    const start = Math.max(1, this.currentPage - 2);
    const end = Math.min(this.totalPages, this.currentPage + 2);
    for (let i = start; i <= end; i++) p.push(i);
    return p;
  }

  protected goToPage(p: number): void {
    if (p < 1 || p > this.totalPages) return;
    this.currentPage = p;
    this.loadLogs();
  }

  protected actionLabel(a: string): string {
    return ACTION_LABELS[a] ?? a;
  }
}
