import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { ApiService } from '../../../core/services/api.service';
import { NotificationService } from '../../../core/services/notification.service';

interface Dossier {
  id: number;
  numero: string;
  patient_nom: string;
  patient_prenom: string;
  date_creation: string;
}

interface PatientResult {
  idPatient: number;
  idUser: number;
  nom: string;
  prenom: string;
  sexe: string;
  telephone: string;
  email: string;
  dateNaissance: string;
  lieuNaissance: string;
  groupeSanguin: string;
  nomMere: string;
  prenomMere: string;
  nomPere: string;
  prenomPere: string;
  nomPersonnePrevenir: string;
  prenomPersonnePrevenir: string;
  contactPrevenir: string;
  hasDossier: boolean;
}

const mapDossier = (r: Record<string, unknown>): Dossier => {
  const patient = r['patient'] as Record<string, unknown> | undefined;
  const user = patient?.['user'] as Record<string, unknown> | undefined;
  return {
    id: r['idDossier'] as number,
    numero: r['numeroDossier'] as string,
    patient_nom: String(user?.['nom'] ?? ''),
    patient_prenom: String(user?.['prenom'] ?? ''),
    date_creation: r['dateCreation'] as string,
  };
};

@Component({
  selector: 'app-dossiers',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './dossiers.component.html',
  styleUrl: './dossiers.component.css'
})
export class DossiersComponent implements OnInit, OnDestroy {
  private readonly apiService = inject(ApiService);
  private readonly http = inject(HttpClient);
  private readonly fb = inject(FormBuilder);
  private readonly notification = inject(NotificationService);

  protected loading = true;
  protected error = false;
  protected dossiers: Dossier[] = [];
  protected showForm = false;
  protected formMode: 'create' = 'create';
  protected form: FormGroup = this.fb.group({
    nom: ['', Validators.required],
    prenom: ['', Validators.required],
    sexe: ['', Validators.required],
    telephone: ['', [Validators.required, Validators.pattern(/^[0-9]{8,}$/)]],
    email: ['', [Validators.required, Validators.email]],
    password: [''],
    dateNaissance: ['', Validators.required],
    lieuNaissance: ['', Validators.required],
    groupeSanguin: [''],
    nomMere: [''],
    prenomMere: [''],
    nomPere: [''],
    prenomPere: [''],
    nomPersonnePrevenir: [''],
    prenomPersonnePrevenir: [''],
    contactPrevenir: [''],
  });
  protected submitting = false;
  protected successMessage = '';

  protected patientSearchQuery = '';
  protected patientSearchResults: PatientResult[] = [];
  protected patientSearching = false;
  protected selectedPatient: PatientResult | null = null;
  protected creationMode: 'new' | 'existing' = 'new';

  private searchTimeout: ReturnType<typeof setTimeout> | null = null;

  ngOnInit(): void {
    this.loadDossiers();
  }

  ngOnDestroy(): void {
    if (this.searchTimeout) {
      clearTimeout(this.searchTimeout);
    }
  }

  protected loadDossiers(): void {
    this.loading = true;
    this.error = false;
    this.apiService.getList<Dossier>('gerant/dossiers', undefined, mapDossier).subscribe({
      next: (data) => {
        this.dossiers = data;
        this.loading = false;
      },
      error: () => {
        this.error = true;
        this.loading = false;
      }
    });
  }

  openCreateForm(): void {
    this.formMode = 'create';
    this.creationMode = 'new';
    this.selectedPatient = null;
    this.form.reset();
    this.patientSearchQuery = '';
    this.patientSearchResults = [];
    this.successMessage = '';
    this.form.enable();
    this.showForm = true;
  }

  closeForm(): void {
    this.showForm = false;
    this.submitting = false;
    this.successMessage = '';
    this.selectedPatient = null;
    this.patientSearchResults = [];
  }

  onPatientSearchInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value.trim();
    this.patientSearchQuery = value;
    this.selectedPatient = null;

    if (this.searchTimeout) {
      clearTimeout(this.searchTimeout);
    }

    if (value.length < 2) {
      this.patientSearchResults = [];
      this.patientSearching = false;
      return;
    }

    this.patientSearching = true;

    this.searchTimeout = setTimeout(() => {
      const url = `/api/gerant/patients/search?q=${encodeURIComponent(value)}`;
      console.log('[Search] GET', url);
      this.http.get<{ data: PatientResult[] }>(url).subscribe({
        next: (res) => {
          console.log('[Search] results:', res.data?.length ?? 0, res.data);
          this.patientSearchResults = res.data ?? [];
          this.patientSearching = false;
        },
        error: (err) => {
          console.error('[Search] ERROR', err.status, err.statusText, err.error);
          this.patientSearchResults = [];
          this.patientSearching = false;
        }
      });
    }, 350);
  }

  selectPatient(p: PatientResult): void {
    if (p.hasDossier) {
      this.notification.warning('Attention', 'Ce patient possède déjà un dossier. Vous ne pouvez pas créer un doublon.');
      return;
    }

    this.selectedPatient = p;
    this.creationMode = 'existing';
    this.patientSearchQuery = '';
    this.patientSearchResults = [];

    this.form.patchValue({
      nom: p.nom,
      prenom: p.prenom,
      sexe: p.sexe,
      telephone: p.telephone,
      email: p.email,
      dateNaissance: p.dateNaissance,
      lieuNaissance: p.lieuNaissance,
      groupeSanguin: p.groupeSanguin || '',
      nomMere: p.nomMere || '',
      prenomMere: p.prenomMere || '',
      nomPere: p.nomPere || '',
      prenomPere: p.prenomPere || '',
      nomPersonnePrevenir: p.nomPersonnePrevenir || '',
      prenomPersonnePrevenir: p.prenomPersonnePrevenir || '',
      contactPrevenir: p.contactPrevenir || '',
      password: '',
    });

    this.form.get('nom')?.disable();
    this.form.get('prenom')?.disable();
    this.form.get('sexe')?.disable();
    this.form.get('telephone')?.disable();
    this.form.get('email')?.disable();
    this.form.get('dateNaissance')?.disable();
    this.form.get('lieuNaissance')?.disable();
    this.form.get('password')?.clearValidators();
    this.form.get('password')?.updateValueAndValidity();
  }

  clearPatientSelection(): void {
    this.selectedPatient = null;
    this.creationMode = 'new';
    this.form.enable();
    this.form.reset();
  }

  onSubmit(): void {
    if (this.form.invalid) return;
    this.submitting = true;
    this.successMessage = '';

    if (this.selectedPatient) {
      const formValue = this.form.getRawValue();
      this.apiService.post('gerant/dossiers/pour-patient', {
        idPatient: this.selectedPatient.idPatient,
        groupeSanguin: formValue.groupeSanguin || null,
        nomMere: formValue.nomMere || null,
        prenomMere: formValue.prenomMere || null,
        nomPere: formValue.nomPere || null,
        prenomPere: formValue.prenomPere || null,
        nomPersonnePrevenir: formValue.nomPersonnePrevenir || null,
        prenomPersonnePrevenir: formValue.prenomPersonnePrevenir || null,
        contactPrevenir: formValue.contactPrevenir || null,
      }).subscribe({
        next: () => {
          this.notification.success('Succès', 'Dossier créé pour le patient existant');
          this.form.reset();
          this.loadDossiers();
          this.closeForm();
        },
        error: (err) => {
          this.notification.error('Erreur', err.error?.message || 'Une erreur est survenue lors de la création du dossier');
          this.submitting = false;
        }
      });
    } else {
      this.apiService.post('gerant/dossiers', this.form.value).subscribe({
        next: () => {
          this.notification.success('Succès', 'Patient et dossier créés avec succès');
          this.form.reset();
          this.loadDossiers();
          this.closeForm();
        },
        error: (err) => {
          this.notification.error('Erreur', err.error?.message || 'Une erreur est survenue lors de la création du dossier');
          this.submitting = false;
        }
      });
    }
  }

  confirmDelete(id: number): void {
    if (confirm('Êtes-vous sûr de vouloir supprimer ce dossier ?')) {
      this.apiService.delete('gerant/dossiers', id).subscribe({
        next: () => {
          this.notification.success('Succès', 'Dossier supprimé avec succès');
          this.loadDossiers();
        },
        error: (err) => {
          this.notification.error('Erreur', err.error?.message || 'Une erreur est survenue lors de la suppression du dossier');
        }
      });
    }
  }
}
