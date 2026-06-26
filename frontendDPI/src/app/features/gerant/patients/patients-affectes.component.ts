import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Subject, debounceTime, distinctUntilChanged, switchMap } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';

interface PatientAffecte {
  id: number;
  nom: string;
  prenom: string;
  service: string;
  date_affectation: string;
  statut: string;
}

interface PatientResult {
  idPatient: number;
  nom: string;
  prenom: string;
  telephone: string;
  email: string;
}

const mapPatient = (r: Record<string, unknown>): PatientAffecte => {
  const user = r['user'] as Record<string, unknown> | undefined;
  return {
    id: r['id_patient'] as number ?? r['idPatient'] as number,
    nom: user?.['nom'] as string ?? '',
    prenom: user?.['prenom'] as string ?? '',
    service: '',
    date_affectation: r['created_at'] as string ?? '',
    statut: '',
  };
};

@Component({
  selector: 'app-patients-affectes',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './patients-affectes.component.html',
  styleUrl: './patients-affectes.component.css'
})
export class PatientsAffectesComponent implements OnInit {
  private readonly apiService = inject(ApiService);
  private readonly fb = inject(FormBuilder);
  private readonly searchSubject = new Subject<string>();

  protected loading = true;
  protected error = false;
  protected patients: PatientAffecte[] = [];
  protected showForm = false;
  protected form: FormGroup = this.fb.group({
    idPatient: [null as number | null, Validators.required],
    motif: [''],
    idService: [null as number | null, Validators.required],
    dateAffectation: [new Date().toISOString().substring(0, 10), Validators.required],
    statut: ['en_cours'],
  });
  protected submitting = false;

  protected patientSearchQuery = '';
  protected patientSearchResults: PatientResult[] = [];
  protected patientSearching = false;
  protected selectedPatientName = '';

  protected services: { id: number; nom: string }[] = [];

  ngOnInit(): void {
    this.loadPatients();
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

  private loadPatients(): void {
    this.loading = true;
    this.error = false;
    this.apiService.getList<PatientAffecte>('gerant/patients-affectes', undefined, mapPatient).subscribe({
      next: (data) => {
        this.patients = data;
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
    this.form.reset({
      idPatient: null,
      motif: '',
      idService: null,
      dateAffectation: new Date().toISOString().substring(0, 10),
      statut: 'en_cours',
    });
    this.patientSearchQuery = '';
    this.patientSearchResults = [];
    this.selectedPatientName = '';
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
    this.apiService.post('gerant/affectations', {
      idPatient: this.form.value.idPatient,
      motif: this.form.value.motif,
      idService: this.form.value.idService,
      dateAffectation: this.form.value.dateAffectation,
      statut: this.form.value.statut,
    }).subscribe({
      next: () => {
        this.closeForm();
        this.loadPatients();
      },
      error: () => {
        this.submitting = false;
      }
    });
  }
}
