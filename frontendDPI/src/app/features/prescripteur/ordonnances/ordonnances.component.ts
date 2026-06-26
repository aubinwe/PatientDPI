import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators, FormArray, FormsModule } from '@angular/forms';
import { ApiService } from '../../../core/services/api.service';
import { NotificationService } from '../../../core/services/notification.service';
import { Subject, debounceTime, distinctUntilChanged, switchMap } from 'rxjs';

@Component({
  selector: 'app-ordonnances',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, DatePipe],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title">Ordonnances</h1>
        <p class="page-subtitle">Gérez les prescriptions médicales</p>
      </div>
      <div class="btn-group">
        <button class="btn btn-primary" (click)="openForm()">
          <i class="fas fa-plus"></i> Nouvelle ordonnance
        </button>
      </div>
    </div>

    @if (loading) {
      <div class="loading-state"><i class="fas fa-spinner fa-spin"></i> Chargement...</div>
    } @else if (ordonnances.length === 0) {
      <div class="card">
        <div class="empty-state">
          <i class="fas fa-prescription"></i>
          <p>Aucune ordonnance pour le moment.</p>
        </div>
      </div>
    } @else {
      <div class="data-table-wrapper">
        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Patient</th>
                <th>Prescripteur</th>
                <th>Nbr Médicaments</th>
                <th class="cell-actions">Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (ord of ordonnances; track ord.id) {
                <tr>
                  <td>{{ ord.date | date:'shortDate' }}</td>
                  <td>{{ ord.patient_nom }} {{ ord.patient_prenom }}</td>
                  <td>{{ ord.prescripteur_nom }}</td>
                  <td>{{ ord.lignesCount }}</td>
                  <td class="cell-actions">
                    <div class="action-btns">
                      <button class="action-btn action-btn-view" (click)="genererFiche(ord.id)"><i class="fas fa-file-pdf"></i> PDF</button>
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    }

    <!-- Modal Form -->
    @if (showForm) {
      <div class="modal-overlay">
        <div class="modal-content" style="max-width: 600px;">
          <h3>Créer une Ordonnance</h3>
          <form [formGroup]="form" (ngSubmit)="onSubmit()">
            
            <div class="form-group">
              <label class="form-label">Dossier Patient</label>
              <div class="search-input-wrapper">
                <input type="text" class="form-input" 
                       placeholder="Rechercher par numéro de dossier..." 
                       [(ngModel)]="dossierSearchQuery" 
                       [ngModelOptions]="{standalone: true}" 
                       (input)="onDossierSearchInput()">
                <div *ngIf="dossierSearching" class="search-loading"><i class="fas fa-spinner fa-spin"></i></div>
              </div>
              <div *ngIf="dossierSearchResults.length > 0" class="search-results">
                <div *ngFor="let d of dossierSearchResults" class="search-result-item" (click)="selectDossier(d)">
                  <strong>#{{ d.numeroDossier }}</strong> - {{ d.patient.user.nom }} {{ d.patient.user.prenom }}
                </div>
              </div>
              <div *ngIf="selectedDossierLabel" class="selected-item mt-2 text-green">
                <i class="fas fa-check-circle"></i> Sélectionné : {{ selectedDossierLabel }}
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">Notes globales (facultatif)</label>
              <textarea formControlName="notes" class="form-textarea" rows="2"></textarea>
            </div>

            <hr class="my-4">
            
            <div class="form-group-header flex justify-between align-center mb-3">
              <h4 class="m-0">Médicaments</h4>
              <button type="button" class="btn btn-outline btn-sm" (click)="addLigne()">
                <i class="fas fa-plus"></i> Ajouter un médicament
              </button>
            </div>

            <div formArrayName="lignes">
              @for (ligne of lignes.controls; track $index; let i = $index) {
                <div [formGroupName]="i" class="ligne-card mb-3 p-3 bg-light border-radius">
                  <div class="flex justify-between mb-2">
                    <strong>Médicament #{{ i + 1 }}</strong>
                    <button type="button" class="btn-icon text-red" (click)="removeLigne(i)" *ngIf="lignes.length > 1">
                      <i class="fas fa-trash"></i>
                    </button>
                  </div>
                  <div class="grid-2-cols gap-3 mb-2">
                    <div>
                      <label class="form-label text-sm">Nom du médicament</label>
                      <input type="text" formControlName="medicament" class="form-input form-input-sm" required>
                    </div>
                    <div>
                      <label class="form-label text-sm">Posologie (ex: 1 cp matin et soir)</label>
                      <input type="text" formControlName="posologie" class="form-input form-input-sm" required>
                    </div>
                  </div>
                  <div>
                    <label class="form-label text-sm">Durée (ex: 5 jours)</label>
                    <input type="text" formControlName="duree" class="form-input form-input-sm" required>
                  </div>
                </div>
              }
            </div>

            <div class="form-actions mt-4">
              <button type="button" class="btn btn-secondary" (click)="closeForm()" [disabled]="submitting">Annuler</button>
              <button type="submit" class="btn btn-primary" [disabled]="form.invalid || lignes.length === 0 || submitting">
                <i class="fas fa-spinner fa-spin" *ngIf="submitting"></i>
                {{ submitting ? 'Enregistrement...' : 'Créer l\\'ordonnance' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
  styles: [`
    .ligne-card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; }
    .grid-2-cols { display: grid; grid-template-columns: 1fr 1fr; }
    .text-sm { font-size: 11px; margin-bottom: 2px; }
    .form-input-sm { padding: 6px 10px; font-size: 13px; }
    .btn-icon { background: none; border: none; cursor: pointer; }
    .text-red { color: #dc2626; }
    .text-green { color: #10b981; font-weight: 500; font-size: 13px; }
    .search-results { border: 1px solid #e2e8f0; border-top: none; max-height: 150px; overflow-y: auto; background: white; position: absolute; z-index: 10; width: 100%; border-radius: 0 0 6px 6px; }
    .search-result-item { padding: 8px 12px; cursor: pointer; border-bottom: 1px solid #f1f5f9; font-size: 13px; }
    .search-result-item:hover { background: #f8fafc; color: #2E7D32; }
    .search-input-wrapper { position: relative; }
  `]
})
export class OrdonnancesComponent implements OnInit {
  private api = inject(ApiService);
  private fb = inject(FormBuilder);
  private notification = inject(NotificationService);
  private readonly searchSubject = new Subject<string>();

  loading = true;
  showForm = false;
  submitting = false;
  ordonnances: any[] = [];

  form: FormGroup = this.fb.group({
    idDossier: [null as number | null, Validators.required],
    notes: [''],
    lignes: this.fb.array([])
  });

  dossierSearchQuery = '';
  dossierSearchResults: any[] = [];
  dossierSearching = false;
  selectedDossierLabel = '';

  get lignes() {
    return this.form.get('lignes') as FormArray;
  }

  ngOnInit(): void {
    this.loadOrdonnances();

    this.searchSubject.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      switchMap(q => {
        if (q.length < 2) {
          this.dossierSearchResults = [];
          return [];
        }
        this.dossierSearching = true;
        return this.api.get<{ data: any[] }>(`gerant/dossiers/search?q=${q}`);
      })
    ).subscribe({
      next: (res) => {
        this.dossierSearchResults = res.data ?? [];
        this.dossierSearching = false;
      },
      error: () => {
        this.dossierSearchResults = [];
        this.dossierSearching = false;
      }
    });
  }

  loadOrdonnances(): void {
    this.loading = true;
    this.api.getList<any>('prescripteur/ordonnances', undefined, (r: any) => {
      const dossier = r['dossierPatient'];
      const user = dossier?.patient?.user;
      const prescripteur = r['prescripteur']?.user;
      return {
        id: r['idOrdonnance'],
        date: r['datePrescription'] || r['created_at'],
        patient_nom: user?.nom || '',
        patient_prenom: user?.prenom || '',
        prescripteur_nom: prescripteur ? `${prescripteur.prenom} ${prescripteur.nom}` : '',
        lignesCount: Array.isArray(r['lignes']) ? r['lignes'].length : 0
      };
    }).subscribe({
      next: (res) => { this.ordonnances = res; this.loading = false; },
      error: () => this.loading = false,
    });
  }

  onDossierSearchInput(): void {
    this.form.patchValue({ idDossier: null });
    this.selectedDossierLabel = '';
    this.searchSubject.next(this.dossierSearchQuery);
  }

  selectDossier(d: any): void {
    this.form.patchValue({ idDossier: d.idDossier });
    this.selectedDossierLabel = `#${d.numeroDossier} - ${d.patient.user.nom} ${d.patient.user.prenom}`;
    this.dossierSearchQuery = '';
    this.dossierSearchResults = [];
  }

  openForm(): void {
    this.form.reset();
    this.lignes.clear();
    this.addLigne();
    this.dossierSearchQuery = '';
    this.dossierSearchResults = [];
    this.selectedDossierLabel = '';
    this.showForm = true;
  }

  closeForm(): void {
    this.showForm = false;
    this.submitting = false;
  }

  addLigne(): void {
    this.lignes.push(this.fb.group({
      medicament: ['', Validators.required],
      posologie: ['', Validators.required],
      duree: ['', Validators.required]
    }));
  }

  removeLigne(index: number): void {
    this.lignes.removeAt(index);
  }

  onSubmit(): void {
    if (this.form.invalid || this.submitting) return;
    this.submitting = true;
    
    this.api.post('prescripteur/ordonnances', this.form.value).subscribe({
      next: () => {
        this.notification.success('Succès', 'Ordonnance créée avec succès');
        this.closeForm();
        this.loadOrdonnances();
      },
      error: () => {
        this.submitting = false;
      }
    });
  }

  genererFiche(id: number): void {
    alert("Fonctionnalité PDF à intégrer avec le backend pour l'ordonnance #" + id);
  }
}
