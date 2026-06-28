import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { debounceTime, distinctUntilChanged, switchMap, of, finalize } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import { NotificationService } from '../../../core/services/notification.service';

interface Reference {
  id: number;
  date: string;
  nom: string;
  prenom: string;
  structure_destination: string;
  structure_depart?: string;
  urgence: string;
  statut: string;
  type?: string;
  description?: string;
  numeroReference: string;
  numeroDossier: string;
  motifRefus?: string;
  dateDecision?: string;
  serviceDestination?: string;
  prescripteurDestination?: string;
  isMine: boolean;
}

interface ConsultationOption {
  idConsultation: number;
  idDossier: number;
  dateConsultation: string;
  nom: string;
  prenom: string;
}

interface DossierResult {
  idDossier: number;
  numeroDossier: string;
  patient: { idPatient: number; user: { nom: string; prenom: string; telephone: string } };
}

const mapReference = (r: Record<string, unknown>): Reference => {
  const dossier = r['dossierPatient'] as Record<string, unknown> | undefined;
  const patient = dossier?.['patient'] as Record<string, unknown> | undefined;
  const user = patient?.['user'] as Record<string, unknown> | undefined;
  const prescripteurDest = r['prescripteurDestination'] as Record<string, unknown> | undefined;
  const prescripteurDestUser = prescripteurDest?.['gerant'] as Record<string, unknown> | undefined;
  const prescripteurDestUserInfo = prescripteurDestUser?.['user'] as Record<string, unknown> | undefined;
  const serviceDest = r['serviceDestination'] as Record<string, unknown> | undefined;
  return {
    id: r['idReference'] as number,
    date: String(r['createdAt'] ?? r['created_at'] ?? ''),
    nom: String(user?.['nom'] ?? ''),
    prenom: String(user?.['prenom'] ?? ''),
    structure_destination: String(r['structureDestination'] ?? ''),
    structure_depart: String(r['structureDepart'] ?? ''),
    urgence: String(r['niveauUrgence'] ?? ''),
    statut: String(r['statut'] ?? ''),
    type: String(r['type'] ?? ''),
    description: String(r['descriptionRef'] ?? ''),
    numeroReference: String(r['numeroReference'] ?? ''),
    numeroDossier: String(dossier?.['numeroDossier'] ?? ''),
    motifRefus: String(r['motifRefus'] ?? ''),
    dateDecision: String(r['dateDecision'] ?? ''),
    serviceDestination: serviceDest ? String(serviceDest['nomService'] ?? '') : '',
    prescripteurDestination: prescripteurDestUserInfo
      ? `Dr. ${prescripteurDestUserInfo['prenom'] ?? ''} ${prescripteurDestUserInfo['nom'] ?? ''}`
      : '',
    isMine: r['idPrescripteur'] === r['_currentPrescripteurId'],
  };
};

const mapConsultationOption = (r: Record<string, unknown>): ConsultationOption => {
  const dossier = r['dossierPatient'] as Record<string, unknown> | undefined;
  const patient = dossier?.['patient'] as Record<string, unknown> | undefined;
  const user = patient?.['user'] as Record<string, unknown> | undefined;
  return {
    idConsultation: (r['idConsultation'] as number),
    idDossier: (dossier?.['idDossier'] as number) ?? 0,
    dateConsultation: String(r['dateConsultation'] ?? ''),
    nom: String(user?.['nom'] ?? ''),
    prenom: String(user?.['prenom'] ?? ''),
  };
};

@Component({
  selector: 'app-reference',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="page-header">
      <div>
        <h2 class="page-title">Références</h2>
        <p class="page-subtitle">Références créées et transférées</p>
      </div>
      <button (click)="openNewForm()" class="btn btn-primary">
        <i class="fas fa-plus"></i> Nouvelle référence
      </button>
    </div>

    <!-- Tabs -->
    <div class="tabs mb-3">
      <button class="tab" [class.active]="activeTab === 'all'" (click)="filterTab('all')">
        Toutes <span class="badge">{{ countAll }}</span>
      </button>
      <button class="tab" [class.active]="activeTab === 'mine'" (click)="filterTab('mine')">
        Mes références <span class="badge">{{ countMine }}</span>
      </button>
      <button class="tab" [class.active]="activeTab === 'assigned'" (click)="filterTab('assigned')">
        Transférées à moi <span class="badge">{{ countAssigned }}</span>
      </button>
    </div>

    @if (loading) {
      <div class="loading-state"><i class="fas fa-spinner fa-spin"></i> Chargement...</div>
    } @else if (error) {
      <div class="error-state"><i class="fas fa-exclamation-triangle"></i> Erreur lors du chargement.</div>
    } @else {
      @if (filteredReferences.length === 0) {
        <div class="card">
          <div class="empty-state">
            <i class="fas fa-exchange-alt"></i>
            <p>Aucune référence trouvée.</p>
          </div>
        </div>
      } @else {
        <div class="data-table-wrapper">
          <table class="data-table">
            <thead>
              <tr>
                <th>N° Réf</th>
                <th>Patient</th>
                <th>Origine</th>
                <th>Destination</th>
                <th>Transféré à</th>
                <th>Urgence</th>
                <th>Statut</th>
                <th class="cell-actions">Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (r of filteredReferences; track r.id) {
                <tr [class.row-transferred]="!r.isMine">
                  <td><code>{{ r.numeroReference }}</code></td>
                  <td>{{ r.nom }} {{ r.prenom }}</td>
                  <td>{{ r.structure_depart }}</td>
                  <td>{{ r.structure_destination }}</td>
                  <td>{{ r.prescripteurDestination || '—' }}</td>
                  <td><span class="status-badge" [ngClass]="'status-' + r.urgence">{{ r.urgence }}</span></td>
                  <td><span class="status-badge" [ngClass]="'status-' + r.statut">{{ formatStatut(r.statut) }}</span></td>
                  <td class="cell-actions">
                    <div class="action-btns">
                      <button (click)="openDetail(r)" class="action-btn action-btn-view"><i class="fas fa-eye"></i></button>
                      <button (click)="genererFiche(r)" class="action-btn action-btn-default"><i class="fas fa-file-pdf"></i></button>
                      @if (r.statut === 'en_attente' && r.isMine) {
                        <button (click)="envoyer(r)" class="action-btn action-btn-send"><i class="fas fa-paper-plane"></i></button>
                        <button (click)="openEditForm(r)" class="action-btn action-btn-edit"><i class="fas fa-edit"></i></button>
                        <button (click)="confirmDelete(r)" class="action-btn action-btn-delete"><i class="fas fa-trash"></i></button>
                      }
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    }

    <!-- Modal Create / Edit -->
    @if (showForm) {
      <div class="modal-overlay">
        <div class="modal-content" style="max-width:550px;">
          <h3>{{ formMode === 'create' ? 'Nouvelle référence' : 'Modifier la référence' }}</h3>
          <form [formGroup]="form" (ngSubmit)="onSubmit()">
            <div class="form-group" *ngIf="formMode === 'create'">
              <label class="form-label">Consultation <span class="required">*</span></label>
              <select formControlName="idConsultation" class="form-select" (change)="onConsultationChange()">
                <option [ngValue]="null">Sélectionner une consultation</option>
                @for (c of consultations; track c.idConsultation) {
                  <option [ngValue]="c.idConsultation">{{ c.dateConsultation }} — {{ c.nom }} {{ c.prenom }}</option>
                }
              </select>
            </div>
            <div class="form-group" *ngIf="formMode === 'create'">
              <label class="form-label">Dossier Patient</label>
              <div class="search-container">
                <input class="form-input" [formControl]="dossierSearchControl"
                       placeholder="Rechercher un dossier..." autocomplete="off" />
                @if (dossierSearching) {
                  <div class="search-loading"><i class="fas fa-spinner fa-spin"></i></div>
                }
              </div>
              @if (dossierSearchResults.length > 0) {
                <div class="search-results">
                  @for (d of dossierSearchResults; track d.idDossier) {
                    <div class="search-item" (mousedown)="$event.preventDefault()" (click)="selectDossier(d)">
                      #{{ d.numeroDossier }} — {{ d.patient.user.nom }} {{ d.patient.user.prenom }}
                    </div>
                  }
                </div>
              }
              @if (selectedDossierLabel) {
                <div class="text-green" style="margin-top:4px;font-size:13px;">
                  <i class="fas fa-check-circle"></i> Sélectionné : {{ selectedDossierLabel }}
                </div>
              }
            </div>
            <div class="form-group">
              <label class="form-label">Niveau d'urgence <span class="required">*</span></label>
              <select formControlName="niveauUrgence" class="form-select">
                <option value="">Sélectionner</option>
                <option value="urgent">Urgent</option>
                <option value="semi_urgent">Semi-urgent</option>
                <option value="non_urgent">Non urgent</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Description <span class="required">*</span></label>
              <textarea formControlName="descriptionRef" rows="3" class="form-textarea" placeholder="Motif de la référence..."></textarea>
            </div>
            <div class="form-group" *ngIf="formMode === 'create'">
              <label class="form-label">Structure de départ <span class="required">*</span></label>
              <select formControlName="structureDepart" class="form-select">
                <option value="">Sélectionner...</option>
                @for (s of structures; track s.idSanitaire) {
                  <option [value]="s.nomSanitaire">{{ s.nomSanitaire }}</option>
                }
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Structure de destination <span class="required">*</span></label>
              <select formControlName="structureDestination" class="form-select">
                <option value="">Sélectionner...</option>
                @for (s of structures; track s.idSanitaire) {
                  <option [value]="s.nomSanitaire">{{ s.nomSanitaire }}</option>
                }
              </select>
            </div>
            <div class="form-actions">
              <button type="button" (click)="closeForm()" class="btn btn-secondary" [disabled]="submitting">Annuler</button>
              <button type="submit" class="btn btn-primary" [disabled]="form.invalid || submitting">
                <i class="fas fa-spinner fa-spin" *ngIf="submitting"></i>
                {{ submitting ? 'Enregistrement...' : 'Enregistrer' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    }

    <!-- Modal Detail -->
    @if (showDetail && detailItem) {
      <div class="modal-overlay" (click)="closeDetail()">
        <div class="modal-content" (click)="$event.stopPropagation()" style="max-width:550px;">
          <h3><i class="fas fa-file-alt"></i> Détails de la référence</h3>
          <div class="detail-grid">
            <div class="detail-row"><strong>N° Référence :</strong> {{ detailItem.numeroReference }}</div>
            <div class="detail-row"><strong>Patient :</strong> {{ detailItem.nom }} {{ detailItem.prenom }}</div>
            <div class="detail-row"><strong>N° Dossier :</strong> {{ detailItem.numeroDossier }}</div>
            <div class="detail-row"><strong>Type :</strong> {{ detailItem.type || 'reference' }}</div>
            <div class="detail-row"><strong>Structure départ :</strong> {{ detailItem.structure_depart }}</div>
            <div class="detail-row"><strong>Structure destination :</strong> {{ detailItem.structure_destination }}</div>
            <div class="detail-row"><strong>Urgence :</strong> <span class="status-badge" [ngClass]="'status-' + detailItem.urgence">{{ detailItem.urgence }}</span></div>
            <div class="detail-row"><strong>Description :</strong> {{ detailItem.description }}</div>
            <div class="detail-row"><strong>Statut :</strong> <span class="status-badge" [ngClass]="'status-' + detailItem.statut">{{ formatStatut(detailItem.statut) }}</span></div>
            @if (detailItem.serviceDestination) {
              <div class="detail-row"><strong>Service transféré :</strong> {{ detailItem.serviceDestination }}</div>
            }
            @if (detailItem.prescripteurDestination) {
              <div class="detail-row"><strong>Prescripteur assigné :</strong> {{ detailItem.prescripteurDestination }}</div>
            }
            @if (detailItem.motifRefus) {
              <div class="detail-row"><strong>Motif de refus :</strong> {{ detailItem.motifRefus }}</div>
            }
            @if (detailItem.dateDecision) {
              <div class="detail-row"><strong>Date de décision :</strong> {{ detailItem.dateDecision | date:'dd/MM/yyyy HH:mm' }}</div>
            }
          </div>
          <div class="form-actions">
            <button type="button" (click)="genererFiche(detailItem!)" class="btn btn-primary"><i class="fas fa-file-pdf"></i> PDF</button>
            <button type="button" class="btn btn-secondary" (click)="closeDetail()">Fermer</button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    .tabs { display: flex; gap: 0.5rem; border-bottom: 2px solid #e2e8f0; padding-bottom: 0; }
    .tab { padding: 0.5rem 1rem; border: none; background: none; cursor: pointer; font-size: 0.85rem; color: #64748b; border-bottom: 2px solid transparent; margin-bottom: -2px; transition: all 0.2s; }
    .tab:hover { color: #1e293b; }
    .tab.active { color: #166534; border-bottom-color: #166534; font-weight: 600; }
    .badge { background: #e2e8f0; color: #475569; border-radius: 10px; padding: 1px 6px; font-size: 0.7rem; margin-left: 4px; }
    .tab.active .badge { background: #d1fae5; color: #065f46; }
    .row-transferred { background: #f0fdf4; }
    .detail-grid { display: flex; flex-direction: column; gap: 0.6rem; padding: 0.75rem 0; }
    .detail-row { font-size: 0.88rem; color: #334155; }
    .detail-row strong { color: #1e293b; min-width: 140px; display: inline-block; }
    code { background: #f1f5f9; padding: 2px 6px; border-radius: 4px; font-size: 0.8rem; color: #475569; }
  `]
})
export class ReferenceComponent implements OnInit {
  private readonly apiService = inject(ApiService);
  private readonly fb = inject(FormBuilder);
  private readonly notification = inject(NotificationService);

  loading = true;
  error = false;
  references: Reference[] = [];
  filteredReferences: Reference[] = [];
  activeTab: 'all' | 'mine' | 'assigned' = 'all';
  countAll = 0;
  countMine = 0;
  countAssigned = 0;
  consultations: any[] = [];
  showForm = false;
  showDetail = false;
  formMode: 'create' | 'edit' = 'create';
  selectedItem: Reference | null = null;
  detailItem: Reference | null = null;
  submitting = false;

  structures: any[] = [];
  dossierSearchResults: DossierResult[] = [];
  dossierSearching = false;
  selectedDossierLabel = '';
  dossierSearchControl = this.fb.control('');

  form = this.fb.group({
    idDossier: [null as number | null, Validators.required],
    idConsultation: [null as number | null, Validators.required],
    niveauUrgence: ['', Validators.required],
    descriptionRef: ['', Validators.required],
    structureDepart: ['', Validators.required],
    structureDestination: ['', Validators.required],
    type: ['reference']
  });

  ngOnInit(): void {
    this.loadReferences();
    this.loadConsultations();
    this.loadStructures();

    this.dossierSearchControl.valueChanges.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      switchMap(q => {
        if (!q || q.length < 2) {
          this.dossierSearchResults = [];
          return of({ data: [] as DossierResult[] });
        }
        this.dossierSearching = true;
        return this.apiService.get<{ data: DossierResult[] }>(`gerant/dossiers/search?q=${q}`).pipe(
          finalize(() => { this.dossierSearching = false; })
        );
      })
    ).subscribe({
      next: (res) => { this.dossierSearchResults = res.data ?? []; },
      error: () => { this.dossierSearchResults = []; }
    });
  }

  filterTab(tab: 'all' | 'mine' | 'assigned'): void {
    this.activeTab = tab;
    if (tab === 'mine') {
      this.filteredReferences = this.references.filter(r => r.isMine);
    } else if (tab === 'assigned') {
      this.filteredReferences = this.references.filter(r => !r.isMine);
    } else {
      this.filteredReferences = [...this.references];
    }
  }

  private updateCounts(): void {
    this.countAll = this.references.length;
    this.countMine = this.references.filter(r => r.isMine).length;
    this.countAssigned = this.references.filter(r => !r.isMine).length;
  }

  selectDossier(d: DossierResult): void {
    this.form.patchValue({ idDossier: d.idDossier });
    this.selectedDossierLabel = `#${d.numeroDossier} — ${d.patient.user.nom} ${d.patient.user.prenom}`;
    this.dossierSearchControl.setValue('', { emitEvent: false });
    this.dossierSearchResults = [];
  }

  onConsultationChange(): void {
    const selected = this.consultations.find(c => c.idConsultation === this.form.value.idConsultation);
    if (selected?.idDossier) {
      this.form.patchValue({ idDossier: selected.idDossier });
      this.selectedDossierLabel = `#${selected.nom} ${selected.prenom}`;
    }
  }

  private loadStructures(): void {
    this.apiService.get<{ data: { idSanitaire: number; nomSanitaire: string }[] }>('gerant/structures-liste').subscribe({
      next: (res) => { this.structures = res.data ?? []; },
    });
  }

  private loadConsultations(): void {
    this.apiService.getList<ConsultationOption>('prescripteur/consultations', undefined, mapConsultationOption).subscribe({
      next: (data) => { this.consultations = data; }
    });
  }

  private loadReferences(): void {
    this.loading = true;
    this.apiService.get<any>('prescripteur/references').subscribe({
      next: (res) => {
        this.references = (res.data ?? []).map((r: any) => mapReference(r));
        this.updateCounts();
        this.filterTab(this.activeTab);
        this.loading = false;
      },
      error: () => {
        this.error = true;
        this.loading = false;
      }
    });
  }

  openNewForm(): void {
    this.formMode = 'create';
    this.selectedItem = null;
    this.form.reset({ idDossier: null, idConsultation: null, niveauUrgence: '', descriptionRef: '', structureDepart: '', structureDestination: '', type: 'reference' });
    this.showForm = true;
  }

  openEditForm(r: Reference): void {
    this.formMode = 'edit';
    this.selectedItem = r;
    this.form.patchValue({ niveauUrgence: r.urgence, descriptionRef: r.description || '', structureDestination: r.structure_destination, type: r.type || 'reference' });
    this.showForm = true;
  }

  openDetail(r: Reference): void {
    this.detailItem = r;
    this.showDetail = true;
  }

  closeDetail(): void {
    this.showDetail = false;
    this.detailItem = null;
  }

  genererFiche(r: Reference): void {
    this.apiService.downloadBlob(`prescripteur/references/${r.id}/fiche`).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `reference-${r.numeroReference || r.id}.pdf`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => window.URL.revokeObjectURL(url), 1000);
      },
      error: () => {
        this.notification.error('Erreur', 'Impossible de générer le PDF.');
      }
    });
  }

  closeForm(): void {
    this.showForm = false;
    this.submitting = false;
    this.selectedItem = null;
  }

  onSubmit(): void {
    if (this.form.invalid || this.submitting) return;
    this.submitting = true;
    const raw = this.form.value;

    if (this.formMode === 'create') {
      this.apiService.post('prescripteur/references', {
        idDossier: raw.idDossier,
        idConsultation: raw.idConsultation,
        niveauUrgence: raw.niveauUrgence,
        descriptionRef: raw.descriptionRef,
        structureDepart: raw.structureDepart,
        structureDestination: raw.structureDestination,
        type: raw.type || 'reference',
      }).subscribe({
        next: () => {
          this.notification.success('Succès', 'Référence créée avec succès');
          this.closeForm();
          this.loadReferences();
        },
        error: (err: any) => {
          this.notification.error('Erreur', err.error?.message || 'Erreur lors de la création');
          this.submitting = false;
        }
      });
    } else if (this.selectedItem) {
      this.apiService.put('prescripteur/references', this.selectedItem.id, {
        niveauUrgence: raw.niveauUrgence,
        descriptionRef: raw.descriptionRef,
        structureDestination: raw.structureDestination,
      }).subscribe({
        next: () => {
          this.notification.success('Succès', 'Référence mise à jour');
          this.closeForm();
          this.loadReferences();
        },
        error: (err: any) => {
          this.notification.error('Erreur', err.error?.message || 'Erreur lors de la mise à jour');
          this.submitting = false;
        }
      });
    }
  }

  envoyer(r: Reference): void {
    this.apiService.post(`prescripteur/references/${r.id}/envoyer`, {}).subscribe({
      next: () => {
        this.notification.success('Succès', 'Référence envoyée.');
        this.loadReferences();
      },
      error: (err: any) => {
        this.notification.error('Erreur', err.error?.message || 'Erreur lors de l\'envoi.');
      }
    });
  }

  confirmDelete(r: Reference): void {
    if (window.confirm(`Supprimer la référence ${r.numeroReference} ?`)) {
      this.apiService.delete('prescripteur/references', r.id).subscribe({
        next: () => {
          this.notification.success('Succès', 'Référence supprimée');
          this.loadReferences();
        },
        error: (err: any) => {
          this.notification.error('Erreur', err.error?.message || 'Erreur lors de la suppression');
        }
      });
    }
  }

  formatStatut(s: string): string {
    const map: Record<string, string> = {
      en_attente: 'En attente',
      acceptee: 'Acceptée',
      refusee: 'Refusée',
      traitee: 'Traitée',
    };
    return map[s] ?? s;
  }
}
