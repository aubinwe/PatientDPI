import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Subject, debounceTime, distinctUntilChanged, switchMap } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import { NotificationService } from '../../../core/services/notification.service';

interface Admission {
  id: number;
  patient_nom: string;
  patient_prenom: string;
  service: string;
  date_admission: string;
  type_admission: string;
  statut: string;
}

interface PatientResult {
  idPatient: number;
  nom: string;
  prenom: string;
  telephone: string;
  email: string;
}

const mapAdmission = (r: Record<string, unknown>): Admission => {
  const acte = r['acteMedical'] as Record<string, unknown> | undefined;
  const dossier = acte?.['dossierPatient'] as Record<string, unknown> | undefined;
  const patient = dossier?.['patient'] as Record<string, unknown> | undefined;
  const user = patient?.['user'] as Record<string, unknown> | undefined;
  return {
    id: (r['idHospitalisation'] as number),
    patient_nom: String(user?.['nom'] ?? ''),
    patient_prenom: String(user?.['prenom'] ?? ''),
    service: '',
    date_admission: String(r['dateAdmission'] ?? acte?.['dateDebut'] ?? ''),
    type_admission: String(r['typeAdmission'] ?? 'programme'),
    statut: String(r['statutHospi'] ?? ''),
  };
};

@Component({
  selector: 'app-admission',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './admission.component.html',
  styleUrl: './admission.component.css'
})
export class AdmissionComponent implements OnInit {
  private readonly apiService = inject(ApiService);
  private readonly fb = inject(FormBuilder);
  private readonly notification = inject(NotificationService);
  private readonly searchSubject = new Subject<string>();

  protected loading = true;
  protected error = false;
  protected admissions: Admission[] = [];
  protected showForm = false;
  protected formMode: 'create' | 'edit' = 'create';
  protected selectedId: number | null = null;
  protected form: FormGroup = this.fb.group({
    idPatient: [null as number | null, Validators.required],
    motif: ['', Validators.required],
    dateAdmission: [new Date().toISOString().substring(0, 10), Validators.required],
    typeAdmission: ['programme', Validators.required],
    service: [''],
    date_admission: ['']
  });
  protected submitting = false;

  protected patientSearchQuery = '';
  protected patientSearchResults: PatientResult[] = [];
  protected patientSearching = false;
  protected selectedPatientName = '';

  ngOnInit(): void {
    this.loadAdmissions();
    this.searchSubject.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      switchMap(q => {
        if (q.length < 2) {
          this.patientSearchResults = [];
          return [];
        }
        this.patientSearching = true;
        return this.apiService.get<{ data: PatientResult[] }>(`gerant/patients/search?q=${q}`);
      })
    ).subscribe({
      next: (res) => {
        this.patientSearchResults = res.data ?? [];
        this.patientSearching = false;
      },
      error: () => {
        this.patientSearchResults = [];
        this.patientSearching = false;
      }
    });
  }

  onPatientSearchInput(): void {
    this.form.patchValue({ idPatient: null });
    this.selectedPatientName = '';
    this.searchSubject.next(this.patientSearchQuery);
  }

  selectPatient(p: PatientResult): void {
    this.form.patchValue({ idPatient: p.idPatient });
    this.selectedPatientName = `${p.nom} ${p.prenom}`;
    this.patientSearchQuery = '';
    this.patientSearchResults = [];
  }

  private loadAdmissions(): void {
    this.loading = true;
    this.error = false;
    this.apiService.getList<Admission>('gerant/admissions', undefined, mapAdmission).subscribe({
      next: (data) => {
        this.admissions = data;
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
    this.selectedId = null;
    this.form.reset({
      idPatient: null,
      motif: '',
      dateAdmission: new Date().toISOString().substring(0, 10),
      typeAdmission: 'programme',
      service: '',
      date_admission: '',
    });
    this.patientSearchQuery = '';
    this.patientSearchResults = [];
    this.selectedPatientName = '';
    this.showForm = true;
  }

  openEditForm(a: Admission): void {
    this.formMode = 'edit';
    this.selectedId = a.id;
    this.form.patchValue({ service: a.service, date_admission: a.date_admission });
    this.showForm = true;
  }

  closeForm(): void {
    this.showForm = false;
    this.submitting = false;
    this.patientSearchResults = [];
  }

  onSubmit(): void {
    if (this.form.invalid) return;
    this.submitting = true;
    const raw = this.form.value;
    const body = this.formMode === 'create'
      ? { idPatient: raw.idPatient, motif: raw.motif, dateAdmission: raw.dateAdmission, typeAdmission: raw.typeAdmission }
      : { service: raw.service, date_admission: raw.date_admission };
    const obs = this.formMode === 'create'
      ? this.apiService.post('gerant/admissions', body)
      : this.apiService.put('gerant/admissions', this.selectedId!, body);
    obs.subscribe({
      next: () => {
        this.notification.success('Succès', this.formMode === 'create' ? 'Admission créée avec succès' : 'Admission mise à jour avec succès');
        this.closeForm();
        this.loadAdmissions();
      },
      error: (err) => {
        this.notification.error('Erreur', err.error?.message || 'Une erreur est survenue lors de l\'enregistrement de l\'admission');
        this.submitting = false;
      }
    });
  }

  confirmDelete(id: number): void {
    if (confirm('Êtes-vous sûr de vouloir supprimer cette admission ?')) {
      this.apiService.delete('gerant/admissions', id).subscribe({
        next: () => {
          this.notification.success('Succès', 'Admission supprimée avec succès');
          this.loadAdmissions();
        },
        error: (err) => {
          this.notification.error('Erreur', err.error?.message || 'Une erreur est survenue lors de la suppression de l\'admission');
        }
      });
    }
  }

  formatTypeAdmission(type: string): string {
    const labels: Record<string, string> = {
      'urgence': 'Urgence',
      'programme': 'Programmée',
      'pas_urgence': 'Pas d\'urgence',
    };
    return labels[type] ?? type;
  }
}
