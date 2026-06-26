import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../../../core/services/api.service';
import { NotificationService } from '../../../core/services/notification.service';

interface Service {
  id: number;
  nom: string;
  description: string;
  structureSanitaire: string;
}

@Component({
  selector: 'app-services',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title">Gestion des Services</h1>
        <p class="page-subtitle">Administration des services hospitaliers</p>
      </div>
      <button class="btn btn-primary" (click)="openForm()">
        <i class="fas fa-plus"></i> Nouveau service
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
              <th>Nom du Service</th>
              <th>Description</th>
              <th>Structure Sanitaire</th>
              <th class="cell-actions">Actions</th>
            </tr>
          </thead>
          <tbody>
            @for (s of services; track s.id) {
              <tr>
                <td>#{{ s.id }}</td>
                <td><strong>{{ s.nom }}</strong></td>
                <td>{{ s.description || 'Aucune description disponible' }}</td>
                <td>{{ s.structureSanitaire }}</td>
                <td class="cell-actions">
                  <div class="action-btns">
                    <button class="action-btn action-btn-edit" (click)="editService(s)"><i class="fas fa-edit"></i></button>
                    <button class="action-btn action-btn-delete" (click)="deleteService(s.id)"><i class="fas fa-trash"></i></button>
                  </div>
                </td>
              </tr>
            } @empty {
              <tr><td colspan="5" class="text-center p-4">Aucun service trouvé.</td></tr>
            }
          </tbody>
        </table>
      </div>
    }

    <!-- Modal Form -->
    @if (showForm) {
      <div class="modal-overlay">
        <div class="modal-content" style="max-width: 500px;">
          <h3>{{ formMode === 'create' ? 'Créer un service' : 'Modifier un service' }}</h3>
          <form [formGroup]="form" (ngSubmit)="onSubmit()">
            
            <div class="form-group">
              <label class="form-label">Nom du Service <span class="text-red">*</span></label>
              <input type="text" formControlName="nomService" class="form-input">
            </div>

            <div class="form-group">
              <label class="form-label">Description</label>
              <textarea formControlName="descriptionService" rows="3" class="form-textarea"></textarea>
            </div>

            <div class="form-group">
              <label class="form-label">Structure Sanitaire <span class="text-red">*</span></label>
              <select formControlName="idSanitaire" class="form-input">
                <option value="">Sélectionner une structure</option>
                @for (str of structures; track str.id) {
                  <option [value]="str.id">{{ str.nom }}</option>
                }
              </select>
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
export class ServicesComponent implements OnInit {
  private api = inject(ApiService);
  private fb = inject(FormBuilder);
  private notification = inject(NotificationService);

  loading = true;
  services: Service[] = [];
  structures: any[] = [];
  
  showForm = false;
  formMode: 'create' | 'edit' = 'create';
  selectedId: number | null = null;
  submitting = false;

  form: FormGroup = this.fb.group({
    nomService: ['', Validators.required],
    descriptionService: [''],
    idSanitaire: ['', Validators.required]
  });

  ngOnInit(): void {
    this.loadServices();
    this.loadStructures();
  }

  loadServices(): void {
    this.loading = true;
    this.api.getList<Service>('admin/services', undefined, (r: any) => ({
      id: r.idService,
      nom: r.nomService,
      description: r.descriptionService,
      structureSanitaire: r.structureSanitaire?.nomSanitaire || ''
    })).subscribe({
      next: (res) => { this.services = res; this.loading = false; },
      error: () => this.loading = false
    });
  }

  loadStructures(): void {
    this.api.getList<any>('admin/structures', undefined, (r: any) => ({
      id: r.idSanitaire, nom: r.nomSanitaire
    })).subscribe(res => this.structures = res);
  }

  openForm(): void {
    this.formMode = 'create';
    this.selectedId = null;
    this.form.reset();
    this.showForm = true;
  }

  editService(s: any): void {
    this.formMode = 'edit';
    this.selectedId = s.id;
    this.form.patchValue({
      nomService: s.nom,
      descriptionService: s.description,
      idSanitaire: this.structures.find(str => str.nom === s.structureSanitaire)?.id || ''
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
      ? this.api.post('admin/services', this.form.value)
      : this.api.put('admin/services', this.selectedId!, this.form.value);

    req.subscribe({
      next: () => {
        this.notification.success('Succès', 'Service enregistré avec succès');
        this.closeForm();
        this.loadServices();
      },
      error: () => {
        this.submitting = false;
      }
    });
  }

  deleteService(id: number): void {
    if (confirm('Êtes-vous sûr de vouloir supprimer ce service ?')) {
      this.api.delete('admin/services', id).subscribe({
        next: () => {
          this.notification.success('Succès', 'Service supprimé');
          this.loadServices();
        },
        error: () => {
        }
      });
    }
  }
}
