import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { debounceTime, distinctUntilChanged, switchMap, of, finalize } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import { NotificationService } from '../../../core/services/notification.service';

interface Consultation {
  id: number;
  date: string;
  patient_nom: string;
  patient_prenom: string;
  symptomes: string;
  diagnostic: string;
  numeroDossier?: string;
}

interface DossierResult {
  idDossier: number;
  numeroDossier: string;
  patient: { idPatient: number; user: { nom: string; prenom: string; telephone: string } };
}

const mapConsultation = (r: Record<string, unknown>): Consultation => {
  const dossier = r['dossierPatient'] as Record<string, unknown> | undefined;
  const patient = dossier?.['patient'] as Record<string, unknown> | undefined;
  const user = patient?.['user'] as Record<string, unknown> | undefined;
  return {
    id: (r['idConsultation'] as number),
    date: String(r['dateConsultation'] ?? ''),
    patient_nom: String(user?.['nom'] ?? ''),
    patient_prenom: String(user?.['prenom'] ?? ''),
    symptomes: String(r['symptome'] ?? ''),
    diagnostic: String(r['diagnostic'] ?? ''),
    numeroDossier: String(dossier?.['numeroDossier'] ?? ''),
  };
};

@Component({
  selector: 'app-consultation',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './consultation.component.html',
  styleUrl: './consultation.component.css'
})
export class ConsultationComponent implements OnInit {
  private readonly apiService = inject(ApiService);
  private readonly fb = inject(FormBuilder);
  private readonly notification = inject(NotificationService);

  protected loading = true;
  protected error = false;
  protected consultations: Consultation[] = [];
  protected showForm = false;
  protected showDetail = false;
  protected formMode: 'create' | 'edit' = 'create';
  protected selectedItem: Consultation | null = null;
  protected detailItem: Consultation | null = null;
  protected submitting = false;

  protected form = this.fb.group({
    idDossier: [null as number | null, Validators.required],
    symptome: [''],
    ordonnance: [''],
    diagnostic: [''],
  });

  protected dossierSearchResults: DossierResult[] = [];
  protected dossierSearching = false;
  protected selectedDossierLabel = '';
  protected dossierSearchControl = this.fb.control('');

  ngOnInit(): void {
    this.loadConsultations();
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

  private loadConsultations(): void {
    this.apiService.getList<Consultation>('prescripteur/consultations', undefined, mapConsultation).subscribe({
      next: (data) => {
        this.consultations = data;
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
    this.form.reset({ idDossier: null, symptome: '', ordonnance: '', diagnostic: '' });
    this.dossierSearchResults = [];
    this.selectedDossierLabel = '';
    this.showForm = true;
  }

  protected openEditForm(c: Consultation): void {
    this.formMode = 'edit';
    this.selectedItem = c;
    this.form.patchValue({
      symptome: c.symptomes,
      ordonnance: '',
      diagnostic: c.diagnostic,
    });
    this.showForm = true;
  }

  protected openDetail(c: Consultation): void {
    this.detailItem = c;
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
    this.form.reset({ idDossier: null, symptome: '', ordonnance: '', diagnostic: '' });
    this.dossierSearchResults = [];
  }

  protected onSubmit(): void {
    if (this.form.invalid || this.submitting) return;
    this.submitting = true;
    const raw = this.form.getRawValue();
    
    if (this.formMode === 'create') {
      this.apiService.post('prescripteur/consultations', {
        idDossier: raw.idDossier,
        symptome: raw.symptome,
        ordonnance: raw.ordonnance,
        diagnostic: raw.diagnostic,
      }).subscribe({ 
        next: () => {
          this.notification.success('Succès', 'Consultation créée avec succès');
          this.closeForm(); 
          this.loading = true; 
          this.loadConsultations(); 
        },
        error: (err) => {
          this.notification.error('Erreur', err.error?.message || 'Une erreur est survenue lors de la création de la consultation');
          this.submitting = false;
        }
      });
    } else if (this.selectedItem) {
      this.apiService.put('prescripteur/consultations', this.selectedItem.id, {
        symptome: raw.symptome,
        diagnostic: raw.diagnostic,
        ordonnance: raw.ordonnance,
      }).subscribe({ 
        next: () => {
          this.notification.success('Succès', 'Consultation mise à jour avec succès');
          this.closeForm(); 
          this.loading = true; 
          this.loadConsultations(); 
        },
        error: (err) => {
          this.notification.error('Erreur', err.error?.message || 'Une erreur est survenue lors de la mise à jour de la consultation');
          this.submitting = false;
        }
      });
    }
  }

  protected confirmDelete(c: Consultation): void {
    if (window.confirm(`Supprimer la consultation du ${c.date} ?`)) {
      this.apiService.delete('prescripteur/consultations', c.id).subscribe({
        next: () => {
          this.notification.success('Succès', 'Consultation supprimée avec succès');
          this.loading = true; 
          this.loadConsultations(); 
        },
        error: (err) => {
          this.notification.error('Erreur', err.error?.message || 'Une erreur est survenue lors de la suppression de la consultation');
        }
      });
    }
  }
}
