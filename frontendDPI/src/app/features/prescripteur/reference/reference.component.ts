import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { debounceTime, distinctUntilChanged, switchMap, of, finalize } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import { NotificationService } from '../../../core/services/notification.service';

interface Reference {
  id: number;
  date: string;
  patient_nom: string;
  patient_prenom: string;
  structure_destination: string;
  structure_depart?: string;
  urgence: string;
  statut: string;
  type?: string;
  description?: string;
  numeroReference?: string;
  numeroDossier?: string;
}

interface ConsultationOption {
  idConsultation: number;
  idDossier: number;
  dateConsultation: string;
  patient_nom: string;
  patient_prenom: string;
}

interface DossierResult {
  idDossier: number;
  numeroDossier: string;
  patient: { idPatient: number; user: { nom: string; prenom: string; telephone: string } };
}

const mapReference = (r: Record<string, unknown>): Reference => {
  const dossier = r['dossierPatient'] as Record<string, unknown> | undefined;
  const patient = dossier?.['patient'] as Record<string, unknown> | undefined;
  const user = patient?.['user'] as Record<string, unknown> | undefined;
  return {
    id: r['idReference'] as number,
    date: r['created_at'] as string ?? '',
    patient_nom: String(user?.['nom'] ?? ''),
    patient_prenom: String(user?.['prenom'] ?? ''),
    structure_destination: r['structureDestination'] as string ?? '',
    structure_depart: r['structureDepart'] as string ?? '',
    urgence: r['niveauUrgence'] as string ?? '',
    statut: r['statut'] as string ?? '',
    description: r['descriptionRef'] as string ?? '',
    numeroReference: r['numeroReference'] as string ?? '',
    numeroDossier: dossier?.['numeroDossier'] as string ?? '',
  };
};

const mapConsultationOption = (r: Record<string, unknown>): ConsultationOption => {
  const dossier = r['dossierPatient'] as Record<string, unknown> | undefined;
  const patient = dossier?.['patient'] as Record<string, unknown> | undefined;
  const user = patient?.['user'] as Record<string, unknown> | undefined;
  return {
    idConsultation: (r['idConsultation'] as number),
    idDossier: (dossier?.['idDossier'] as number) ?? 0,
    dateConsultation: String(r['dateConsultation'] ?? ''),
    patient_nom: String(user?.['nom'] ?? ''),
    patient_prenom: String(user?.['prenom'] ?? ''),
  };
};

@Component({
  selector: 'app-reference',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './reference.component.html',
  styleUrl: './reference.component.css'
})
export class ReferenceComponent implements OnInit {
  private readonly apiService = inject(ApiService);
  private readonly fb = inject(FormBuilder);
  private readonly notification = inject(NotificationService);

  protected loading = true;
  protected error = false;
  protected references: Reference[] = [];
  protected consultations: any[] = [];
  protected showForm = false;
  protected showDetail = false;
  protected formMode: 'create' | 'edit' = 'create';
  protected selectedItem: Reference | null = null;
  protected detailItem: Reference | null = null;
  protected submitting = false;

  protected structures: any[] = [];
  protected dossierSearchResults: DossierResult[] = [];
  protected dossierSearching = false;
  protected selectedDossierLabel = '';
  protected dossierSearchControl = this.fb.control('');

  protected form = this.fb.group({
    idDossier: [null as number | null, Validators.required],
    idConsultation: [null as number | null, Validators.required],
    niveauUrgence: ['', Validators.required],
    descriptionRef: ['', Validators.required],
    structureDepart: ['', Validators.required],
    structureDestination: ['', Validators.required],
    type: ['reference']
  });

  ngOnInit(): void {
    this.loadReferences();
    this.loadConsultations();
    this.loadStructures();

    this.dossierSearchControl.valueChanges.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      switchMap(q => {
        if (!q || q.length < 2) {
          this.dossierSearchResults = [];
          return of({ data: [] as DossierResult[] });
        }
        this.dossierSearching = true;
        return this.apiService.get<{ data: DossierResult[] }>(`gerant/dossiers/search?q=${q}`).pipe(
          finalize(() => { this.dossierSearching = false; })
        );
      })
    ).subscribe({
      next: (res) => { this.dossierSearchResults = res.data ?? []; },
      error: () => { this.dossierSearchResults = []; }
    });
  }

  selectDossier(d: DossierResult): void {
    this.form.patchValue({ idDossier: d.idDossier });
    this.selectedDossierLabel = `#${d.numeroDossier} - ${d.patient.user.nom} ${d.patient.user.prenom}`;
    this.dossierSearchControl.setValue('', { emitEvent: false });
    this.dossierSearchResults = [];
  }

  onConsultationChange(): void {
    const selected = this.consultations.find(c => c.idConsultation === this.form.value.idConsultation);
    if (selected?.idDossier) {
      this.form.patchValue({ idDossier: selected.idDossier });
      this.selectedDossierLabel = `#${selected.patient_nom} ${selected.patient_prenom}`;
    }
  }

  private loadStructures(): void {
    this.apiService.get<{ data: { idSanitaire: number; nomSanitaire: string }[] }>('gerant/structures-liste').subscribe({
      next: (res) => { this.structures = res.data ?? []; },
    });
  }

  private loadConsultations(): void {
    this.apiService.getList<ConsultationOption>('prescripteur/consultations', undefined, mapConsultationOption).subscribe({
      next: (data) => {
        this.consultations = data;
      }
    });
  }

  private loadReferences(): void {
    this.apiService.getList<Reference>('prescripteur/references', undefined, mapReference).subscribe({
      next: (data) => {
        this.references = data;
        this.loading = false;
      },
      error: () => {
        this.error = true;
        this.loading = false;
      }
    });
  }

  protected openNewForm(): void {
    this.formMode = 'create';
    this.selectedItem = null;
    this.form.reset({ idDossier: null, idConsultation: null, niveauUrgence: '', descriptionRef: '', structureDepart: '', structureDestination: '', type: 'reference' });
    this.showForm = true;
  }

  protected openEditForm(r: Reference): void {
    this.formMode = 'edit';
    this.selectedItem = r;
    this.form.patchValue({ niveauUrgence: r.urgence, descriptionRef: r.description || '', structureDestination: r.structure_destination, type: r.type || 'reference' });
    this.showForm = true;
  }

  protected openDetail(r: Reference): void {
    this.detailItem = r;
    this.showDetail = true;
  }

  protected closeDetail(): void {
    this.showDetail = false;
    this.detailItem = null;
  }

  protected closeForm(): void {
    this.showForm = false;
    this.submitting = false;
    this.selectedItem = null;
    this.form.reset({ idDossier: null, idConsultation: null, niveauUrgence: '', descriptionRef: '', structureDepart: '', structureDestination: '', type: 'reference' });
  }

  protected onSubmit(): void {
    if (this.form.invalid || this.submitting) return;
    this.submitting = true;
    const raw = this.form.value;

    if (this.formMode === 'create') {
      this.apiService.post('prescripteur/references', {
        idDossier: raw.idDossier,
        idConsultation: raw.idConsultation,
        niveauUrgence: raw.niveauUrgence,
        descriptionRef: raw.descriptionRef,
        structureDepart: raw.structureDepart,
        structureDestination: raw.structureDestination,
        type: raw.type || 'reference',
      }).subscribe({ 
        next: () => {
          this.notification.success('Succès', 'Référence créée avec succès');
          this.closeForm(); 
          this.loading = true; 
          this.loadReferences(); 
        },
        error: (err) => {
          this.notification.error('Erreur', err.error?.message || 'Une erreur est survenue lors de la création de la référence');
          this.submitting = false;
        }
      });
    } else if (this.selectedItem) {
      this.apiService.put('prescripteur/references', this.selectedItem.id, {
        niveauUrgence: raw.niveauUrgence,
        descriptionRef: raw.descriptionRef,
        structureDestination: raw.structureDestination,
      }).subscribe({ 
        next: () => {
          this.notification.success('Succès', 'Référence mise à jour avec succès');
          this.closeForm(); 
          this.loading = true; 
          this.loadReferences(); 
        },
        error: (err) => {
          this.notification.error('Erreur', err.error?.message || 'Une erreur est survenue lors de la mise à jour de la référence');
          this.submitting = false;
        }
      });
    }
  }

  protected confirmDelete(r: Reference): void {
    if (window.confirm(`Supprimer la référence du ${r.date} ?`)) {
      this.apiService.delete('prescripteur/references', r.id).subscribe({
        next: () => {
          this.notification.success('Succès', 'Référence supprimée avec succès');
          this.loading = true; 
          this.loadReferences(); 
        },
        error: (err) => {
          this.notification.error('Erreur', err.error?.message || 'Une erreur est survenue lors de la suppression de la référence');
        }
      });
    }
  }
}
