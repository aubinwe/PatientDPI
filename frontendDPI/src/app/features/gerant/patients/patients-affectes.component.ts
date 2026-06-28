import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Subject, debounceTime, distinctUntilChanged, switchMap } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';

interface PatientAffecte {
  id: number;
  idDossier: number | null;
  nom: string;
  prenom: string;
  date_affectation: string;
  service: string;
  prescripteur: string;
  statut: string;
}

interface PatientResult {
  idPatient: number;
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
}

interface StructureResult {
  idSanitaire: number;
  nomSanitaire: string;
}

const mapPatient = (r: Record<string, unknown>): PatientAffecte => {
  const user = r['user'] as Record<string, unknown> | undefined;
  const dossier = r['dossierPatient'] as Record<string, unknown> | undefined;
  const actes = dossier?.['actesMedicaux'] as Record<string, unknown>[] | undefined;
  const lastActe = actes?.[0] as Record<string, unknown> | undefined;
  const prescripteur = lastActe?.['prescripteur'] as Record<string, unknown> | undefined;
  const gerant = prescripteur?.['gerant'] as Record<string, unknown> | undefined;
  const service = gerant?.['service'] as Record<string, unknown> | undefined;
  const prescripteurUser = prescripteur?.['user'] as Record<string, unknown> | undefined;

  return {
    id: r['idPatient'] as number ?? r['id_patient'] as number,
    idDossier: dossier?.['idDossier'] as number ?? null,
    nom: user?.['nom'] as string ?? '',
    prenom: user?.['prenom'] as string ?? '',
    date_affectation: r['createdAt'] as string ?? r['created_at'] as string ?? '',
    service: service?.['nomService'] as string ?? '',
    prescripteur: prescripteurUser ? `${prescripteurUser['prenom'] ?? ''} ${prescripteurUser['nom'] ?? ''}`.trim() : '',
    statut: lastActe?.['statut'] as string ?? '',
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
  private readonly authService = inject(AuthService);
  private readonly notification = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly searchSubject = new Subject<string>();

  protected loading = true;
  protected error = false;
  protected patients: PatientAffecte[] = [];
  protected showForm = false;
  protected form: FormGroup = this.fb.group({
    idPatient: [null as number | null, Validators.required],
    motif: [''],
    idService: [null as number | null, Validators.required],
    idPrescripteur: [null as number | null, Validators.required],
    dateAffectation: [new Date().toISOString().substring(0, 10), Validators.required],
    statut: ['en_cours'],
  });
  protected submitting = false;

  protected patientSearchQuery = '';
  protected patientSearchResults: PatientResult[] = [];
  protected patientSearching = false;
  protected selectedPatientName = '';

  protected services: { id: number; nom: string }[] = [];
  protected prescripteurs: PrescripteurResult[] = [];

  protected get isPrescripteur(): boolean {
    return this.authService.getUserRole() === 'prescripteur';
  }

  // Quick action state
  protected quickAction: 'hospitalisation' | 'observation' | 'reference' | null = null;
  protected quickActionPatient: PatientAffecte | null = null;
  protected quickActionSubmitting = false;

  protected hospitalisationForm: FormGroup = this.fb.group({
    motif: ['', [Validators.required, Validators.minLength(10)]],
    chambre: [''],
    lit: [''],
    modeEntree: ['programmee'],
  });

  protected observationForm: FormGroup = this.fb.group({
    motif: ['', [Validators.required, Validators.minLength(10)]],
    dureeObservation: [24, [Validators.required, Validators.min(1), Validators.max(72)]],
    signesVitaux: [''],
  });

  protected referenceForm: FormGroup = this.fb.group({
    niveauUrgence: ['', Validators.required],
    descriptionRef: ['', Validators.required],
    structureDepart: ['', Validators.required],
    structureDestination: ['', Validators.required],
  });

  protected structures: StructureResult[] = [];

  ngOnInit(): void {
    this.loadPatients();
    this.loadServices();
    if (this.isPrescripteur) {
      this.loadStructures();
    }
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

  private loadStructures(): void {
    this.apiService.get<{ data: StructureResult[] }>('gerant/structures-liste').subscribe({
      next: (res) => { this.structures = res.data ?? []; },
    });
  }

  openCreateForm(): void {
    this.form.reset({
      idPatient: null,
      motif: '',
      idService: null,
      idPrescripteur: null,
      dateAffectation: new Date().toISOString().substring(0, 10),
      statut: 'en_cours',
    });
    this.patientSearchQuery = '';
    this.patientSearchResults = [];
    this.selectedPatientName = '';
    this.prescripteurs = [];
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
      idPrescripteur: this.form.value.idPrescripteur,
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

  // Quick actions
  openQuickAction(action: 'hospitalisation' | 'observation' | 'reference', patient: PatientAffecte): void {
    this.quickAction = action;
    this.quickActionPatient = patient;
    if (action === 'hospitalisation') {
      this.hospitalisationForm.reset({ motif: '', chambre: '', lit: '', modeEntree: 'programmee' });
    } else if (action === 'observation') {
      this.observationForm.reset({ motif: '', dureeObservation: 24, signesVitaux: '' });
    } else if (action === 'reference') {
      this.referenceForm.reset({ niveauUrgence: '', descriptionRef: '', structureDepart: '', structureDestination: '' });
    }
  }

  closeQuickAction(): void {
    this.quickAction = null;
    this.quickActionPatient = null;
    this.quickActionSubmitting = false;
  }

  submitQuickAction(): void {
    if (!this.quickActionPatient?.idDossier) return;
    this.quickActionSubmitting = true;

    if (this.quickAction === 'hospitalisation' && this.hospitalisationForm.valid) {
      this.apiService.post('prescripteur/hospitalisations', {
        idDossier: this.quickActionPatient.idDossier,
        motif: this.hospitalisationForm.value.motif,
        chambre: this.hospitalisationForm.value.chambre,
        lit: this.hospitalisationForm.value.lit,
        modeEntree: this.hospitalisationForm.value.modeEntree,
      }).subscribe({
        next: () => {
          this.notification.success('Succès', 'Hospitalisation créée.');
          this.closeQuickAction();
        },
        error: () => { this.quickActionSubmitting = false; }
      });
    } else if (this.quickAction === 'observation' && this.observationForm.valid) {
      this.apiService.post('prescripteur/observations', {
        idDossier: this.quickActionPatient.idDossier,
        motif: this.observationForm.value.motif,
        dureeObservation: this.observationForm.value.dureeObservation,
        signesVitaux: this.observationForm.value.signesVitaux || null,
      }).subscribe({
        next: () => {
          this.notification.success('Succès', 'Mise en observation créée.');
          this.closeQuickAction();
        },
        error: () => { this.quickActionSubmitting = false; }
      });
    } else if (this.quickAction === 'reference' && this.referenceForm.valid) {
      this.router.navigate(['/prescripteur/references'], {
        queryParams: {
          idDossier: this.quickActionPatient.idDossier,
          patient: `${this.quickActionPatient.nom} ${this.quickActionPatient.prenom}`,
        }
      });
      this.closeQuickAction();
    } else {
      this.quickActionSubmitting = false;
    }
  }
}
