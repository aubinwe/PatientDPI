import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Subject, debounceTime, distinctUntilChanged, switchMap } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import { NotificationService } from '../../../core/services/notification.service';

interface Admission {
  id: number;
  idDossier: number | null;
  patient_nom: string;
  patient_prenom: string;
  date_admission: string;
  type_admission: string;
  statut: string;
  chambre: string;
  lit: string;
  service: string;
  prescripteur: string;
  idPrescripteur: number | null;
  idService: number | null;
}

interface PatientResult {
  idPatient: number;
  idDossier: number | null;
  nom: string;
  prenom: string;
  telephone: string;
  email: string;
}

interface PrescripteurResult {
  idPrescripteur: number;
  specialite: string;
  nom: string;
  prenom: string;
  disponibilite: string;
}

const mapAdmission = (r: Record<string, unknown>): Admission => {
  const acte = r['acteMedical'] as Record<string, unknown> | undefined;
  const dossier = acte?.['dossierPatient'] as Record<string, unknown> | undefined;
  const patient = dossier?.['patient'] as Record<string, unknown> | undefined;
  const user = patient?.['user'] as Record<string, unknown> | undefined;
  const prescripteur = acte?.['prescripteur'] as Record<string, unknown> | undefined;
  const gerant = prescripteur?.['gerant'] as Record<string, unknown> | undefined;
  const service = gerant?.['service'] as Record<string, unknown> | undefined;
  const prescripteurUser = prescripteur?.['user'] as Record<string, unknown> | undefined;

  return {
    id: (r['idHospitalisation'] as number),
    idDossier: dossier?.['idDossier'] as number ?? null,
    patient_nom: String(user?.['nom'] ?? ''),
    patient_prenom: String(user?.['prenom'] ?? ''),
    date_admission: String(r['dateAdmission'] ?? acte?.['dateDebut'] ?? ''),
    type_admission: String(r['typeAdmission'] ?? 'programme'),
    statut: String(r['statutHospi'] ?? ''),
    chambre: String(r['chambre'] ?? ''),
    lit: String(r['lit'] ?? ''),
    service: service?.['nomService'] as string ?? '',
    prescripteur: prescripteurUser ? `${prescripteurUser['prenom'] ?? ''} ${prescripteurUser['nom'] ?? ''}`.trim() : '',
    idPrescripteur: prescripteur?.['idPrescripteur'] as number ?? null,
    idService: service?.['idService'] as number ?? null,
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
    idService: [null as number | null],
    idPrescripteur: [null as number | null],
    dateAdmission: [new Date().toISOString().substring(0, 10), Validators.required],
    typeAdmission: ['programme', Validators.required],
    statutHospi: [''],
    chambre: [''],
    lit: [''],
  });
  protected submitting = false;

  protected patientSearchQuery = '';
  protected patientSearchResults: PatientResult[] = [];
  protected patientSearching = false;
  protected selectedPatientName = '';

  protected services: { id: number; nom: string }[] = [];
  protected prescripteurs: PrescripteurResult[] = [];

  ngOnInit(): void {
    this.loadAdmissions();
    this.loadServices();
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

  onServiceChange(): void {
    const idService = this.form.value.idService;
    this.form.patchValue({ idPrescripteur: null });
    this.prescripteurs = [];
    if (idService) {
      this.apiService.get<{ data: PrescripteurResult[] }>(`gerant/prescripteurs/${idService}`).subscribe({
        next: (res) => { this.prescripteurs = res.data ?? []; },
        error: () => { this.prescripteurs = []; },
      });
    }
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

  private loadServices(): void {
    this.apiService.get<{ data: { idService: number; nomService: string }[] }>('gerant/services-liste').subscribe({
      next: (res) => { this.services = (res.data ?? []).map(s => ({ id: s.idService, nom: s.nomService })); },
    });
  }

  openCreateForm(): void {
    this.formMode = 'create';
    this.selectedId = null;
    this.form.reset({
      idPatient: null,
      motif: '',
      idService: null,
      idPrescripteur: null,
      dateAdmission: new Date().toISOString().substring(0, 10),
      typeAdmission: 'programme',
      statutHospi: '',
      chambre: '',
      lit: '',
    });
    this.patientSearchQuery = '';
    this.patientSearchResults = [];
    this.selectedPatientName = '';
    this.prescripteurs = [];
    this.showForm = true;
  }

  openEditForm(a: Admission): void {
    this.formMode = 'edit';
    this.selectedId = a.id;
    this.form.reset({
      idPatient: null,
      motif: '',
      idService: a.idService,
      idPrescripteur: a.idPrescripteur,
      dateAdmission: a.date_admission,
      typeAdmission: a.type_admission,
      statutHospi: a.statut,
      chambre: a.chambre,
      lit: a.lit,
    });
    this.selectedPatientName = `${a.patient_nom} ${a.patient_prenom}`;
    this.prescripteurs = [];

    if (a.idService) {
      this.apiService.get<{ data: PrescripteurResult[] }>(`gerant/prescripteurs/${a.idService}`).subscribe({
        next: (res) => {
          this.prescripteurs = res.data ?? [];
          this.form.patchValue({ idPrescripteur: a.idPrescripteur });
        },
      });
    }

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

    if (this.formMode === 'create') {
      this.apiService.post('gerant/admissions', {
        idPatient: raw.idPatient,
        idPrescripteur: raw.idPrescripteur,
        motif: raw.motif,
        dateAdmission: raw.dateAdmission,
        typeAdmission: raw.typeAdmission,
      }).subscribe({
        next: () => {
          this.notification.success('Succès', 'Admission créée avec succès');
          this.closeForm();
          this.loadAdmissions();
        },
        error: (err) => {
          this.notification.error('Erreur', err.error?.message || 'Une erreur est survenue');
          this.submitting = false;
        }
      });
    } else {
      this.apiService.put('gerant/admissions', this.selectedId!, {
        statutHospi: raw.statutHospi,
        typeAdmission: raw.typeAdmission,
        chambre: raw.chambre,
        lit: raw.lit,
        dateAdmission: raw.dateAdmission,
      }).subscribe({
        next: () => {
          this.notification.success('Succès', 'Admission mise à jour avec succès');
          this.closeForm();
          this.loadAdmissions();
        },
        error: (err) => {
          this.notification.error('Erreur', err.error?.message || 'Une erreur est survenue');
          this.submitting = false;
        }
      });
    }
  }

  confirmDelete(id: number): void {
    if (confirm('Êtes-vous sûr de vouloir supprimer cette admission ?')) {
      this.apiService.delete('gerant/admissions', id).subscribe({
        next: () => {
          this.notification.success('Succès', 'Admission supprimée avec succès');
          this.loadAdmissions();
        },
        error: (err) => {
          this.notification.error('Erreur', err.error?.message || 'Une erreur est survenue');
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

  getServiceName(id: number | null): string {
    if (!id) return '';
    return this.services.find(s => s.id === id)?.nom ?? '';
  }
}
