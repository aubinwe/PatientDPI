import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../../../core/services/api.service';
import { NotificationService } from '../../../core/services/notification.service';

interface User {
  id: number;
  nom: string;
  prenom: string;
  email: string;
  telephone: string;
  sexe: string;
  role: string;
  structure: string;
  statut: string;
}

interface StructureOption {
  idSanitaire: number;
  nomSanitaire: string;
}

interface ServiceOption {
  idService: number;
  nomService: string;
  idSanitaire: number;
  nomSanitaire: string;
}

const mapUser = (r: Record<string, unknown>): User => {
  const user = r['user'] as Record<string, unknown> | undefined;
  const structure = r['structure'] as Record<string, unknown> | undefined;
  return {
    id: r['idUser'] as number,
    nom: String(r['nom'] ?? user?.['nom'] ?? ''),
    prenom: String(r['prenom'] ?? user?.['prenom'] ?? ''),
    email: String(r['email'] ?? user?.['email'] ?? ''),
    telephone: String(r['telephone'] ?? user?.['telephone'] ?? ''),
    sexe: String(r['sexe'] ?? user?.['sexe'] ?? ''),
    role: String(r['role'] ?? user?.['role'] ?? ''),
    structure: String(structure?.['nomSanitaire'] ?? ''),
    statut: String(r['statut'] ?? 'actif'),
  };
};

@Component({
  selector: 'app-utilisateurs',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title">Gestion des Utilisateurs</h1>
        <p class="page-subtitle">Administration des accès au système</p>
      </div>
      <button class="btn btn-primary" (click)="openForm()">
        <i class="fas fa-plus"></i> Nouvel utilisateur
      </button>
    </div>

    @if (loading) {
      <div class="loading-state"><i class="fas fa-spinner fa-spin"></i> Chargement...</div>
    } @else {
      <div class="data-table-wrapper">
        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr>
                <th>Nom Complet</th>
                <th>Email / Téléphone</th>
                <th>Rôle</th>
                <th>Structure</th>
                <th>Statut</th>
                <th class="cell-actions">Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (u of users; track u.id) {
                <tr>
                  <td><strong>{{ u.nom }} {{ u.prenom }}</strong></td>
                  <td>{{ u.email }}<br><small class="text-muted">{{ u.telephone }}</small></td>
                  <td><span class="status-badge">{{ u.role }}</span></td>
                  <td>{{ u.structure }}</td>
                  <td>
                    <span class="status-badge" [class.status-termine]="u.statut === 'actif'" [class.status-annule]="u.statut === 'inactif'">
                      {{ u.statut }}
                    </span>
                  </td>
                  <td class="cell-actions">
                    <div class="action-btns">
                      <button class="action-btn action-btn-edit" (click)="editUser(u)"><i class="fas fa-edit"></i></button>
                      <button class="action-btn action-btn-delete" (click)="toggleStatut(u)"><i class="fas fa-power-off"></i></button>
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="6" class="text-center p-4">Aucun utilisateur trouvé.</td></tr>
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
          <h3>{{ formMode === 'create' ? 'Créer un utilisateur' : 'Modifier un utilisateur' }}</h3>
          <form [formGroup]="form" (ngSubmit)="onSubmit()">
            
            <div class="grid-2-cols gap-3">
              <div class="form-group">
                <label class="form-label">Nom <span class="text-red">*</span></label>
                <input type="text" formControlName="nom" class="form-input">
              </div>
              <div class="form-group">
                <label class="form-label">Prénom <span class="text-red">*</span></label>
                <input type="text" formControlName="prenom" class="form-input">
              </div>
            </div>

            <div class="grid-2-cols gap-3">
              <div class="form-group">
                <label class="form-label">Email <span class="text-red">*</span></label>
                <input type="email" formControlName="email" class="form-input">
              </div>
              <div class="form-group">
                <label class="form-label">Téléphone <span class="text-red">*</span></label>
                <input type="text" formControlName="telephone" class="form-input">
              </div>
            </div>

            <div class="grid-2-cols gap-3">
              <div class="form-group">
                <label class="form-label">Sexe <span class="text-red">*</span></label>
                <select formControlName="sexe" class="form-input">
                  <option value="">Sélectionner</option>
                  <option value="M">Masculin</option>
                  <option value="F">Féminin</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Rôle <span class="text-red">*</span></label>
                <select formControlName="role" class="form-input">
                  <option value="">Sélectionner un rôle</option>
                  <option value="prescripteur">Prescripteur</option>
                  <option value="gerant">Gérant</option>
                  <option value="administrateur">Administrateur</option>
                </select>
              </div>
            </div>

            @if (form.get('role')?.value === 'prescripteur' || form.get('role')?.value === 'gerant') {
              <div class="grid-2-cols gap-3">
                <div class="form-group">
                  <label class="form-label">Structure sanitaire</label>
                  <select formControlName="idStructure" class="form-input">
                    <option value="">Toutes les structures</option>
                    @for (s of structures; track s.idSanitaire) {
                      <option [value]="s.idSanitaire">{{ s.nomSanitaire }}</option>
                    }
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">Service</label>
                  <select formControlName="idService" class="form-input">
                    <option value="">Sélectionner un service</option>
                    @for (s of filteredServices; track s.idService) {
                      <option [value]="s.idService">{{ s.nomService }}{{ s.nomSanitaire ? ' (' + s.nomSanitaire + ')' : '' }}</option>
                    }
                  </select>
                </div>
              </div>
            }

            @if (form.get('role')?.value === 'prescripteur') {
              <div class="form-group">
                <label class="form-label">Spécialité</label>
                <input type="text" formControlName="specialite" class="form-input" placeholder="Ex: Cardiologie, Pédiatrie...">
              </div>
            }

            <div class="form-group">
              <label class="form-label">Mot de passe <span *ngIf="formMode === 'create'" class="text-red">*</span></label>
              <input type="password" formControlName="password" class="form-input" [placeholder]="formMode === 'edit' ? 'Laisser vide pour ne pas modifier' : ''">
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
  styles: [`
    .grid-2-cols { display: grid; grid-template-columns: 1fr 1fr; }
    .text-red { color: #dc2626; }
    .text-muted { color: #64748b; }
  `]
})
export class UtilisateursComponent implements OnInit {
  private api = inject(ApiService);
  private fb = inject(FormBuilder);
  private notification = inject(NotificationService);

  loading = true;
  users: User[] = [];
  
  showForm = false;
  formMode: 'create' | 'edit' = 'create';
  selectedId: number | null = null;
  submitting = false;

  structures: StructureOption[] = [];
  services: ServiceOption[] = [];
  filteredServices: ServiceOption[] = [];

  form: FormGroup = this.fb.group({
    nom: ['', Validators.required],
    prenom: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    telephone: ['', Validators.required],
    sexe: ['', Validators.required],
    role: ['', Validators.required],
    idStructure: [''],
    idService: [''],
    specialite: [''],
    password: ['']
  });

  ngOnInit(): void {
    this.loadUsers();
    this.loadStructures();
    this.loadServices();

    this.form.get('idStructure')?.valueChanges.subscribe(() => {
      this.filterServicesByStructure();
      this.form.patchValue({ idService: '' });
    });

    this.form.get('role')?.valueChanges.subscribe((role: string) => {
      if (role === 'patient' || role === 'administrateur') {
        this.form.patchValue({ idStructure: '', idService: '', specialite: '' });
      }
    });
  }

  loadUsers(): void {
    this.loading = true;
    this.api.getList<User>('admin/utilisateurs', undefined, mapUser).subscribe({
      next: (res) => { this.users = res; this.loading = false; },
      error: () => this.loading = false
    });
  }

  loadStructures(): void {
    this.api.get<{ data: StructureOption[] }>('admin/structures-liste').subscribe({
      next: (res) => { this.structures = res.data ?? []; },
    });
  }

  loadServices(): void {
    this.api.get<{ data: ServiceOption[] }>('admin/services-liste').subscribe({
      next: (res) => {
        this.services = res.data ?? [];
        this.filterServicesByStructure();
      },
    });
  }

  filterServicesByStructure(): void {
    const idStructure = this.form.get('idStructure')?.value;
    if (idStructure) {
      this.filteredServices = this.services.filter(s => s.idSanitaire === Number(idStructure));
    } else {
      this.filteredServices = [...this.services];
    }
  }

  openForm(): void {
    this.formMode = 'create';
    this.selectedId = null;
    this.form.reset({ role: '', sexe: '', idStructure: '', idService: '', specialite: '' });
    this.form.get('password')?.setValidators(Validators.required);
    this.form.get('password')?.updateValueAndValidity();
    this.filterServicesByStructure();
    this.showForm = true;
  }

  editUser(u: User): void {
    this.formMode = 'edit';
    this.selectedId = u.id;
    this.form.patchValue({
      nom: u.nom,
      prenom: u.prenom,
      email: u.email,
      telephone: u.telephone,
      sexe: u.sexe,
      role: u.role,
      idStructure: '',
      idService: '',
      specialite: '',
      password: ''
    });
    this.form.get('password')?.clearValidators();
    this.form.get('password')?.updateValueAndValidity();
    this.filterServicesByStructure();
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
      ? this.api.post('admin/utilisateurs', this.form.value)
      : this.api.put('admin/utilisateurs', this.selectedId!, this.form.value);

    req.subscribe({
      next: () => {
        this.notification.success('Succès', 'Utilisateur enregistré avec succès');
        this.closeForm();
        this.loadUsers();
      },
      error: () => {
        this.submitting = false;
      }
    });
  }

  toggleStatut(u: User): void {
    if (confirm('Êtes-vous sûr de vouloir modifier le statut de ' + u.nom + ' ?')) {
      this.api.patch('admin/utilisateurs', u.id, { statut: u.statut === 'actif' ? 'inactif' : 'actif' }).subscribe({
        next: () => {
          this.notification.success('Succès', 'Statut modifié');
          this.loadUsers();
        },
        error: () => {
        }
      });
    }
  }
}
