import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpParams } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../../../core/services/api.service';
import { NotificationService } from '../../../core/services/notification.service';

interface ContreReference {
  id: number;
  date: string;
  patient_nom: string;
  patient_prenom: string;
  structure_retour: string;
  statut: string;
  niveauUrgence: string;
  descriptionRef: string;
  numeroReference: string;
}

interface ReferenceOption {
  idReference: number;
  numeroReference: string;
  date: string;
  patient_nom: string;
  patient_prenom: string;
  structureDepart: string;
  structureDestination: string;
}

interface StructureOption {
  idSanitaire: number;
  nomSanitaire: string;
}

const mapContreReference = (r: Record<string, unknown>): ContreReference => {
  const dossier = r['dossierPatient'] as Record<string, unknown> | undefined;
  const patient = dossier?.['patient'] as Record<string, unknown> | undefined;
  const user = patient?.['user'] as Record<string, unknown> | undefined;
  return {
    id: r['idReference'] as number ?? r['id_reference'] as number,
    date: r['created_at'] as string ?? '',
    patient_nom: String(user?.['nom'] ?? ''),
    patient_prenom: String(user?.['prenom'] ?? ''),
    structure_retour: r['structureDepart'] as string ?? '',
    statut: r['statut'] as string ?? '',
    niveauUrgence: r['niveauUrgence'] as string ?? '',
    descriptionRef: r['descriptionRef'] as string ?? '',
    numeroReference: r['numeroReference'] as string ?? '',
  };
};

@Component({
  selector: 'app-contre-reference',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="page-header">
      <div>
        <h2 class="page-title">Contre-Références</h2>
        <p class="page-subtitle">Envoyer des contre-références aux structures d'origine</p>
      </div>
      <button (click)="openNewForm()" class="btn btn-primary">
        <i class="fas fa-paper-plane"></i> Nouvelle contre-référence
      </button>
    </div>

    @if (loading) {
      <div class="loading-state"><i class="fas fa-spinner fa-spin"></i> Chargement...</div>
    } @else if (error) {
      <div class="error-state"><i class="fas fa-exclamation-triangle"></i> {{ error }}</div>
    } @else {
      @if (contreReferences.length === 0) {
        <div class="card">
          <div class="empty-state">
            <i class="fas fa-exchange-alt"></i>
            <p>Aucune contre-référence pour le moment.</p>
          </div>
        </div>
      } @else {
        <div class="data-table-wrapper">
          <table class="data-table">
            <thead>
              <tr>
                <th>N° Réf</th>
                <th>Date</th>
                <th>Patient</th>
                <th>Structure retour</th>
                <th>Urgence</th>
                <th>Statut</th>
                <th class="cell-actions">Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (cr of contreReferences; track cr.id) {
                <tr>
                  <td><code>{{ cr.numeroReference }}</code></td>
                  <td>{{ cr.date | date:'short' }}</td>
                  <td>{{ cr.patient_nom }} {{ cr.patient_prenom }}</td>
                  <td>{{ cr.structure_retour }}</td>
                  <td><span class="status-badge" [ngClass]="'status-' + cr.niveauUrgence">{{ cr.niveauUrgence }}</span></td>
                  <td><span class="status-badge" [ngClass]="'status-' + cr.statut">{{ cr.statut }}</span></td>
                  <td class="cell-actions">
                    <div class="action-btns">
                      <button (click)="openDetail(cr)" class="action-btn action-btn-view"><i class="fas fa-eye"></i> Détails</button>
                      <button (click)="genererFiche(cr)" class="action-btn action-btn-default"><i class="fas fa-file-pdf"></i> PDF</button>
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    }

    <!-- Modal Create -->
    @if (showForm) {
      <div class="modal-overlay">
        <div class="modal-content" style="max-width: 550px;">
          <h3><i class="fas fa-paper-plane"></i> Nouvelle contre-référence</h3>
          <form [formGroup]="form" (ngSubmit)="onSubmit()">
            <div class="form-group">
              <label class="form-label">Référence acceptée <span class="required">*</span></label>
              <select formControlName="idReference" class="form-select">
                <option [ngValue]="null">Sélectionner une référence</option>
                @for (ref of referenceOptions; track ref.idReference) {
                  <option [ngValue]="ref.idReference">
                    {{ ref.numeroReference }} — {{ ref.patient_nom }} {{ ref.patient_prenom }} ({{ ref.structureDepart }})
                  </option>
                }
              </select>
              <div class="form-hint">Seules les références acceptées sont éligibles pour une contre-référence</div>
            </div>
            <div class="form-group">
              <label class="form-label">Structure de retour <span class="required">*</span></label>
              <select formControlName="structureDestination" class="form-select">
                <option value="">Sélectionner une structure</option>
                @for (s of structures; track s.idSanitaire) {
                  <option [value]="s.nomSanitaire">{{ s.nomSanitaire }}</option>
                }
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Description <span class="required">*</span></label>
              <textarea formControlName="descriptionRef" rows="3" class="form-textarea" placeholder="Motif de la contre-référence..."></textarea>
            </div>
            <div class="form-actions">
              <button type="button" (click)="closeForm()" class="btn btn-secondary" [disabled]="submitting">Annuler</button>
              <button type="submit" class="btn btn-primary" [disabled]="form.invalid || submitting">
                <i class="fas fa-spinner fa-spin" *ngIf="submitting"></i>
                {{ submitting ? 'Envoi...' : 'Envoyer la contre-référence' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    }

    <!-- Modal Detail -->
    @if (showDetail && detailItem) {
      <div class="modal-overlay" (click)="closeDetail()">
        <div class="modal-content" (click)="$event.stopPropagation()" style="max-width: 500px;">
          <h3><i class="fas fa-file-alt"></i> Détails de la contre-référence</h3>
          <div class="detail-grid">
            <div class="detail-row"><strong>N° Référence :</strong> {{ detailItem.numeroReference }}</div>
            <div class="detail-row"><strong>Patient :</strong> {{ detailItem.patient_nom }} {{ detailItem.patient_prenom }}</div>
            <div class="detail-row"><strong>Structure retour :</strong> {{ detailItem.structure_retour }}</div>
            <div class="detail-row"><strong>Urgence :</strong> {{ detailItem.niveauUrgence }}</div>
            <div class="detail-row"><strong>Description :</strong> {{ detailItem.descriptionRef }}</div>
            <div class="detail-row"><strong>Statut :</strong> <span class="status-badge" [ngClass]="'status-' + detailItem.statut">{{ detailItem.statut }}</span></div>
          </div>
          <div class="form-actions">
            <button type="button" class="btn btn-secondary" (click)="closeDetail()">Fermer</button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    .detail-grid { display: flex; flex-direction: column; gap: 0.75rem; padding: 1rem 0; }
    .detail-row { font-size: 0.9rem; color: #334155; }
    .detail-row strong { color: #1e293b; }
  `]
})
export class ContreReferenceComponent implements OnInit {
  private readonly apiService = inject(ApiService);
  private readonly fb = inject(FormBuilder);
  private readonly notification = inject(NotificationService);

  loading = true;
  error = '';
  contreReferences: ContreReference[] = [];
  referenceOptions: ReferenceOption[] = [];
  structures: StructureOption[] = [];
  showForm = false;
  showDetail = false;
  detailItem: ContreReference | null = null;
  submitting = false;

  form = this.fb.group({
    idReference: [null as number | null, Validators.required],
    descriptionRef: ['', Validators.required],
    structureDestination: ['', Validators.required],
  });

  ngOnInit(): void {
    this.loadContreReferences();
    this.loadReferenceOptions();
    this.loadStructures();
  }

  private loadStructures(): void {
    this.apiService.get<{ data: StructureOption[] }>('gerant/structures-liste').subscribe({
      next: (res) => { this.structures = res.data ?? []; },
      error: () => {},
    });
  }

  private loadReferenceOptions(): void {
    const params = new HttpParams().set('type', 'reference');
    this.apiService.getList<any>('prescripteur/references', params, (r: any) => {
      const dossier = r['dossierPatient'];
      const patient = dossier?.['patient'];
      const user = patient?.['user'];
      return {
        idReference: r['idReference'],
        numeroReference: r['numeroReference'] ?? '',
        date: r['created_at'] ?? '',
        patient_nom: user?.['nom'] ?? '',
        patient_prenom: user?.['prenom'] ?? '',
        structureDepart: r['structureDepart'] ?? '',
        structureDestination: r['structureDestination'] ?? '',
      };
    }).subscribe({
      next: (data) => {
        this.referenceOptions = data.filter((r: any) => r.structureDestination);
      }
    });
  }

  private loadContreReferences(): void {
    this.loading = true;
    this.error = '';
    const params = new HttpParams().set('type', 'contre_reference');
    this.apiService.getList<ContreReference>('prescripteur/references', params, mapContreReference).subscribe({
      next: (data) => {
        this.contreReferences = data;
        this.loading = false;
      },
      error: () => {
        this.error = 'Erreur lors du chargement des contre-références.';
        this.loading = false;
      }
    });
  }

  openNewForm(): void {
    this.form.reset({ idReference: null, descriptionRef: '', structureDestination: '' });
    this.showForm = true;
  }

  closeForm(): void {
    this.showForm = false;
    this.submitting = false;
  }

  onSubmit(): void {
    if (this.form.invalid || this.submitting) return;
    this.submitting = true;
    const raw = this.form.value;

    this.apiService.post('prescripteur/contre-references', {
      idReference: raw.idReference,
      descriptionRef: raw.descriptionRef,
      structureDestination: raw.structureDestination,
    }).subscribe({
      next: () => {
        this.notification.success('Succès', 'Contre-référence envoyée avec succès');
        this.closeForm();
        this.loadContreReferences();
      },
      error: (err: any) => {
        this.notification.error('Erreur', err.error?.message || 'Erreur lors de l\'envoi de la contre-référence');
        this.submitting = false;
      }
    });
  }

  openDetail(cr: ContreReference): void {
    this.detailItem = cr;
    this.showDetail = true;
  }

  closeDetail(): void {
    this.showDetail = false;
    this.detailItem = null;
  }

  genererFiche(cr: ContreReference): void {
    this.apiService.downloadBlob(`prescripteur/contre-references/${cr.id}/fiche`).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `contre-reference-${cr.numeroReference || cr.id}.pdf`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => window.URL.revokeObjectURL(url), 1000);
      },
      error: () => {
        this.notification.error('Erreur', 'Impossible de générer la fiche.');
      }
    });
  }
}
