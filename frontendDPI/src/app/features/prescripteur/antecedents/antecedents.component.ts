import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Subject, debounceTime, distinctUntilChanged, switchMap } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';

interface Antecedent {
  idAntecedent: number;
  idDossier: number;
  idPrescripteur: number;
  typeAntecedent: string;
  description: string;
  dateDeclaration: string;
  createdAt: string;
}

interface DossierResult {
  idDossier: number;
  numeroDossier: string;
  patient: { user: { nom: string; prenom: string } };
}

const TYPE_LABELS: Record<string, string> = {
  medical: 'Médical',
  chirurgical: 'Chirurgical',
  familial: 'Familial',
  allergique: 'Allergique',
  gyneco_obstetrical: 'Gynéco-obstétrical',
};

@Component({
  selector: 'app-antecedents',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title">Antécédents médicaux</h1>
        <p class="page-subtitle">Gérez les antécédents des patients</p>
      </div>
    </div>

    @if (alertMessage) {
      <div class="alert alert-{{ alertType }}">
        <i class="fas fa-{{ alertType === 'success' ? 'check-circle' : 'exclamation-circle' }}"></i>
        {{ alertMessage }}
      </div>
    }

    @if (!selectedDossierId) {
      <!-- Step 1: Search dossier -->
      <div class="form-card">
        <div class="form-card-header">
          <h2>Rechercher un dossier patient</h2>
          <p>Saisissez un nom ou numéro de dossier</p>
        </div>
        <div class="form-group">
          <label class="form-label">Recherche</label>
          <div class="search-container">
            <input class="form-input" [(ngModel)]="searchQuery"
                   (input)="onSearchInput()" placeholder="Nom, prénom ou n° dossier..."
                   autocomplete="off">
            @if (searching) {
              <div class="search-loading"><i class="fas fa-spinner"></i> Recherche...</div>
            }
            @if (searchResults.length > 0) {
              <div class="search-results">
                @for (d of searchResults; track d.idDossier) {
                  <div class="search-item" (click)="selectDossier(d)">
                    <strong>#{{ d.numeroDossier }}</strong>
                    {{ d.patient.user.nom }} {{ d.patient.user.prenom }}
                  </div>
                }
              </div>
            }
          </div>
        </div>
      </div>
    } @else {
      <!-- Step 2: Manage antecedents -->
      <div class="card" style="margin-bottom:20px">
        <div class="card-header">
          <h3>
            <i class="fas fa-folder-open"></i>
            Dossier #{{ selectedDossierNumero }}
          </h3>
          <button class="btn btn-outline btn-sm" (click)="resetSearch()">
            <i class="fas fa-arrow-left"></i> Changer de dossier
          </button>
        </div>
      </div>

      <div class="page-header">
        <div></div>
        <button class="btn btn-primary" (click)="openCreateForm()">
          <i class="fas fa-plus"></i> Ajouter un antécédent
        </button>
      </div>

      @if (loadingAntecedents) {
        <div class="loading-state"><i class="fas fa-spinner"></i> Chargement...</div>
      } @else {
        <div class="data-table-wrapper">
          <div class="table-scroll">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Description</th>
                  <th>Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                @for (a of antecedents; track a.idAntecedent) {
                  <tr>
                    <td><span class="status-badge">{{ typeLabel(a.typeAntecedent) }}</span></td>
                    <td>{{ a.description }}</td>
                    <td>{{ a.dateDeclaration | date:'shortDate' }}</td>
                    <td class="cell-actions">
                      <div class="action-btns">
                        <button class="action-btn action-btn-edit" (click)="openEditForm(a)"><i class="fas fa-edit"></i></button>
                        <button class="action-btn action-btn-delete" (click)="confirmDelete(a)"><i class="fas fa-trash"></i></button>
                      </div>
                    </td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="4" class="empty-state">
                      <i class="fas fa-notes-medical"></i>
                      <p>Aucun antécédent enregistré pour ce patient.</p>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }
    }

    <!-- Modal form -->
    @if (showForm) {
      <div class="modal-overlay">
        <div class="modal-content">
          <h3>
            {{ formMode === 'create' ? 'Ajouter un antécédent' : 'Modifier l\'antécédent' }}
            <button class="modal-close-btn" (click)="closeForm()">&times;</button>
          </h3>
          <form [formGroup]="form" (ngSubmit)="onSubmit()">
            <div class="form-group">
              <label class="form-label">Type d'antécédent <span class="required">*</span></label>
              <select class="form-select" formControlName="typeAntecedent">
                <option value="">Sélectionner...</option>
                <option value="medical">Médical</option>
                <option value="chirurgical">Chirurgical</option>
                <option value="familial">Familial</option>
                <option value="allergique">Allergique</option>
                <option value="gyneco_obstetrical">Gynéco-obstétrical</option>
              </select>
              @if (form.get('typeAntecedent')?.invalid && form.get('typeAntecedent')?.touched) {
                <div class="form-error"><i class="fas fa-exclamation-circle"></i> Type requis</div>
              }
            </div>
            <div class="form-group">
              <label class="form-label">Description <span class="required">*</span></label>
              <textarea class="form-textarea" formControlName="description" rows="4"
                        placeholder="Description détaillée de l'antécédent..."></textarea>
              @if (form.get('description')?.invalid && form.get('description')?.touched) {
                <div class="form-error"><i class="fas fa-exclamation-circle"></i> Minimum 5 caractères</div>
              }
            </div>
            <div class="form-group">
              <label class="form-label">Date de déclaration</label>
              <input type="date" class="form-input" formControlName="dateDeclaration">
            </div>
            <div class="form-actions">
              <button type="button" class="btn btn-outline" (click)="closeForm()">Annuler</button>
              <button type="submit" class="btn btn-primary" [disabled]="submitting">
                @if (submitting) { <i class="fas fa-spinner"></i> } @else { <i class="fas fa-save"></i> }
                {{ formMode === 'create' ? 'Ajouter' : 'Enregistrer' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
})
export class AntecedentsComponent implements OnInit {
  private api = inject(ApiService);
  private fb = inject(FormBuilder);
  private searchSubject = new Subject<string>();

  protected searchQuery = '';
  protected searchResults: DossierResult[] = [];
  protected searching = false;
  protected selectedDossierId: number | null = null;
  protected selectedDossierNumero = '';

  protected antecedents: Antecedent[] = [];
  protected loadingAntecedents = false;

  protected showForm = false;
  protected formMode: 'create' | 'edit' = 'create';
  protected selectedAntecedent: Antecedent | null = null;
  protected submitting = false;

  protected alertMessage = '';
  protected alertType: 'success' | 'danger' = 'success';

  protected form = this.fb.group({
    typeAntecedent: ['', Validators.required],
    description: ['', [Validators.required, Validators.minLength(5)]],
    dateDeclaration: [''],
  });

  ngOnInit(): void {
    this.searchSubject.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      switchMap(q => {
        if (q.length < 2) {
          this.searchResults = [];
          this.searching = false;
          return [];
        }
        this.searching = true;
        return this.api.get<{ data: DossierResult[] }>(`gerant/dossiers/search?q=${q}`);
      }),
    ).subscribe({
      next: (res) => { this.searchResults = res.data ?? []; this.searching = false; },
      error: () => { this.searchResults = []; this.searching = false; },
    });
  }

  protected onSearchInput(): void {
    this.searchSubject.next(this.searchQuery);
  }

  protected selectDossier(d: DossierResult): void {
    this.selectedDossierId = d.idDossier;
    this.selectedDossierNumero = d.numeroDossier;
    this.searchQuery = '';
    this.searchResults = [];
    this.loadAntecedents();
  }

  protected resetSearch(): void {
    this.selectedDossierId = null;
    this.selectedDossierNumero = '';
    this.antecedents = [];
  }

  private loadAntecedents(): void {
    if (!this.selectedDossierId) return;
    this.loadingAntecedents = true;
    this.api.get<{ data: Antecedent[] }>(`prescripteur/antecedents/${this.selectedDossierId}`).subscribe({
      next: (res) => { this.antecedents = res.data ?? []; this.loadingAntecedents = false; },
      error: () => { this.loadingAntecedents = false; },
    });
  }

  protected typeLabel(t: string): string {
    return TYPE_LABELS[t] ?? t;
  }

  protected openCreateForm(): void {
    this.formMode = 'create';
    this.selectedAntecedent = null;
    this.form.reset({ typeAntecedent: '', description: '', dateDeclaration: '' });
    this.showForm = true;
  }

  protected openEditForm(a: Antecedent): void {
    this.formMode = 'edit';
    this.selectedAntecedent = a;
    this.form.patchValue({
      typeAntecedent: a.typeAntecedent,
      description: a.description,
      dateDeclaration: a.dateDeclaration?.substring(0, 10) ?? '',
    });
    this.showForm = true;
  }

  protected closeForm(): void {
    this.showForm = false;
    this.submitting = false;
  }

  protected onSubmit(): void {
    if (this.form.invalid) return;
    this.submitting = true;
    this.alertMessage = '';

    const body = { ...this.form.value, idDossier: this.selectedDossierId };

    if (this.formMode === 'create') {
      this.api.post('prescripteur/antecedents', body).subscribe({
        next: () => {
          this.alert('success', 'Antécédent ajouté avec succès.');
          this.closeForm();
          this.loadAntecedents();
        },
        error: () => { this.alert('danger', 'Erreur lors de l\'ajout.'); this.submitting = false; },
      });
    } else if (this.selectedAntecedent) {
      this.api.put('prescripteur/antecedents', this.selectedAntecedent.idAntecedent, body).subscribe({
        next: () => {
          this.alert('success', 'Antécédent mis à jour.');
          this.closeForm();
          this.loadAntecedents();
        },
        error: () => { this.alert('danger', 'Erreur lors de la mise à jour.'); this.submitting = false; },
      });
    }
  }

  protected confirmDelete(a: Antecedent): void {
    if (!window.confirm(`Supprimer cet antécédent ${this.typeLabel(a.typeAntecedent)} ?`)) return;
    this.api.delete('prescripteur/antecedents', a.idAntecedent).subscribe({
      next: () => { this.alert('success', 'Antécédent supprimé.'); this.loadAntecedents(); },
      error: () => { this.alert('danger', 'Erreur lors de la suppression.'); },
    });
  }

  private alert(type: 'success' | 'danger', msg: string): void {
    this.alertType = type;
    this.alertMessage = msg;
    setTimeout(() => this.alertMessage = '', 4000);
  }
}
