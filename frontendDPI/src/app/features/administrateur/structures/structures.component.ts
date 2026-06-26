import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../../../core/services/api.service';
import { NotificationService } from '../../../core/services/notification.service';

interface Structure {
  id: number;
  nom: string;
  type: string;
  adresse: string;
  telephone: string;
}

@Component({
  selector: 'app-structures',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title">Structures Sanitaires</h1>
        <p class="page-subtitle">Administration des établissements de santé</p>
      </div>
      <button class="btn btn-primary" (click)="openForm()">
        <i class="fas fa-plus"></i> Nouvelle structure
      </button>
    </div>

    @if (loading) {
      <div class="loading-state"><i class="fas fa-spinner fa-spin"></i> Chargement...</div>
    } @else {
      <div class="data-table-wrapper">
        <table class="data-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Nom de la structure</th>
              <th>Type</th>
              <th>Adresse</th>
              <th>Téléphone</th>
              <th class="cell-actions">Actions</th>
            </tr>
          </thead>
          <tbody>
            @for (s of structures; track s.id) {
              <tr>
                <td>#{{ s.id }}</td>
                <td><strong>{{ s.nom }}</strong></td>
                <td><span class="status-badge">{{ s.type }}</span></td>
                <td>{{ s.adresse || '—' }}</td>
                <td>{{ s.telephone || '—' }}</td>
                <td class="cell-actions">
                  <div class="action-btns">
                    <button class="action-btn action-btn-edit" (click)="editStructure(s)"><i class="fas fa-edit"></i></button>
                    <button class="action-btn action-btn-delete" (click)="deleteStructure(s.id)"><i class="fas fa-trash"></i></button>
                  </div>
                </td>
              </tr>
            } @empty {
              <tr><td colspan="6" class="text-center p-4">Aucune structure trouvée.</td></tr>
            }
          </tbody>
        </table>
      </div>
    }

    <!-- Modal Form -->
    @if (showForm) {
      <div class="modal-overlay">
        <div class="modal-content" style="max-width: 500px;">
          <h3>{{ formMode === 'create' ? 'Créer une structure' : 'Modifier une structure' }}</h3>
          <form [formGroup]="form" (ngSubmit)="onSubmit()">
            
            <div class="form-group">
              <label class="form-label">Nom de la structure <span class="text-red">*</span></label>
              <input type="text" formControlName="nomSanitaire" class="form-input">
            </div>

            <div class="form-group">
              <label class="form-label">Type <span class="text-red">*</span></label>
              <select formControlName="typeStructure" class="form-input">
                <option value="">Sélectionner un type</option>
                <option value="CSPS">CSPS</option>
                <option value="CMA">CMA</option>
                <option value="CHR">CHR</option>
                <option value="CHU">CHU</option>
              </select>
            </div>

            <div class="form-group">
              <label class="form-label">Adresse</label>
              <textarea formControlName="adresse" rows="2" class="form-textarea"></textarea>
            </div>

            <div class="form-group">
              <label class="form-label">Téléphone</label>
              <input type="text" formControlName="telephone" class="form-input">
            </div>

            <div class="form-actions mt-4">
              <button type="button" class="btn btn-secondary" (click)="closeForm()" [disabled]="submitting">Annuler</button>
              <button type="submit" class="btn btn-primary" [disabled]="form.invalid || submitting">
                <i class="fas fa-spinner fa-spin" *ngIf="submitting"></i>
                {{ formMode === 'create' ? 'Créer' : 'Mettre à jour' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
  styles: [`.text-red { color: #dc2626; }`]
})
export class StructuresComponent implements OnInit {
  private api = inject(ApiService);
  private fb = inject(FormBuilder);
  private notification = inject(NotificationService);

  loading = true;
  structures: Structure[] = [];
  
  showForm = false;
  formMode: 'create' | 'edit' = 'create';
  selectedId: number | null = null;
  submitting = false;

  form: FormGroup = this.fb.group({
    nomSanitaire: ['', Validators.required],
    typeStructure: ['', Validators.required],
    adresse: [''],
    telephone: ['']
  });

  ngOnInit(): void {
    this.loadStructures();
  }

  loadStructures(): void {
    this.loading = true;
    this.api.getList<Structure>('admin/structures', undefined, (r: any) => ({
      id: r.idSanitaire,
      nom: r.nomSanitaire,
      type: r.typeStructure,
      adresse: r.adresse,
      telephone: r.telephone
    })).subscribe({
      next: (res) => { this.structures = res; this.loading = false; },
      error: () => this.loading = false
    });
  }

  openForm(): void {
    this.formMode = 'create';
    this.selectedId = null;
    this.form.reset({ typeStructure: '' });
    this.showForm = true;
  }

  editStructure(s: any): void {
    this.formMode = 'edit';
    this.selectedId = s.id;
    this.form.patchValue({
      nomSanitaire: s.nom,
      typeStructure: s.type,
      adresse: s.adresse,
      telephone: s.telephone
    });
    this.showForm = true;
  }

  closeForm(): void {
    this.showForm = false;
    this.submitting = false;
  }

  onSubmit(): void {
    if (this.form.invalid || this.submitting) return;
    this.submitting = true;

    const req = this.formMode === 'create'
      ? this.api.post('admin/structures', this.form.value)
      : this.api.put('admin/structures', this.selectedId!, this.form.value);

    req.subscribe({
      next: () => {
        this.notification.success('Succès', 'Structure enregistrée avec succès');
        this.closeForm();
        this.loadStructures();
      },
      error: () => {
        this.submitting = false;
      }
    });
  }

  deleteStructure(id: number): void {
    if (confirm('Êtes-vous sûr de vouloir supprimer cette structure sanitaire ?')) {
      this.api.delete('admin/structures', id).subscribe({
        next: () => {
          this.notification.success('Succès', 'Structure supprimée');
          this.loadStructures();
        },
        error: () => {
        }
      });
    }
  }
}
