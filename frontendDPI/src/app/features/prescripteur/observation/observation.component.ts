import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { debounceTime, distinctUntilChanged, switchMap, of, finalize } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import { NotificationService } from '../../../core/services/notification.service';

interface Observation {
  id: number;
  patient_nom: string;
  patient_prenom: string;
  date: string;
  duree: string;
  statut: string;
  motif?: string;
  numeroDossier?: string;
}

interface DossierResult {
  idDossier: number;
  numeroDossier: string;
  patient: { idPatient: number; user: { nom: string; prenom: string; telephone: string } };
}

const mapObservation = (r: Record<string, unknown>): Observation => {
  const acte = r['acteMedical'] as Record<string, unknown> | undefined;
  const dossier = acte?.['dossierPatient'] as Record<string, unknown> | undefined;
  const patient = dossier?.['patient'] as Record<string, unknown> | undefined;
  const user = patient?.['user'] as Record<string, unknown> | undefined;
  return {
    id: (r['idObservation'] as number) ?? (r['idMiseEnObservation'] as number),
    patient_nom: String(user?.['nom'] ?? ''),
    patient_prenom: String(user?.['prenom'] ?? ''),
    date: String(acte?.['dateDebut'] ?? ''),
    duree: String(r['dureeObservation'] ?? ''),
    statut: String(r['statutObservation'] ?? ''),
    motif: String(acte?.['motif'] ?? ''),
    numeroDossier: String(dossier?.['numeroDossier'] ?? ''),
  };
};

@Component({
  selector: 'app-observation',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './observation.component.html',
  styleUrl: './observation.component.css'
})
export class ObservationComponent implements OnInit {
  private readonly apiService = inject(ApiService);
  private readonly fb = inject(FormBuilder);
  private readonly notification = inject(NotificationService);

  protected loading = true;
  protected error = false;
  protected observations: Observation[] = [];
  protected showForm = false;
  protected showDetail = false;
  protected formMode: 'create' | 'edit' = 'create';
  protected selectedItem: Observation | null = null;
  protected detailItem: Observation | null = null;
  protected submitting = false;

  protected form = this.fb.group({
    idDossier: [null as number | null, Validators.required],
    motif: ['', [Validators.required, Validators.minLength(10)]],
    dureeObservation: ['', [Validators.required, Validators.min(1), Validators.max(72)]],
    signesVitaux: [''],
    statutObservation: [''],
  });

  protected dossierSearchResults: DossierResult[] = [];
  protected dossierSearching = false;
  protected selectedDossierLabel = '';
  protected dossierSearchControl = this.fb.control('');

  ngOnInit(): void {
    this.loadObservations();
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

  private loadObservations(): void {
    this.apiService.getList<Observation>('prescripteur/observations', undefined, mapObservation).subscribe({
      next: (data) => {
        this.observations = data;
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
    this.form.get('idDossier')?.setValidators([Validators.required]);
    this.form.get('motif')?.setValidators([Validators.required, Validators.minLength(10)]);
    this.form.get('idDossier')?.updateValueAndValidity();
    this.form.get('motif')?.updateValueAndValidity();
    this.form.reset({ idDossier: null, motif: '', dureeObservation: '', signesVitaux: '' });
    this.dossierSearchResults = [];
    this.selectedDossierLabel = '';
    this.showForm = true;
  }

  protected openEditForm(o: Observation): void {
    this.formMode = 'edit';
    this.selectedItem = o;
    this.form.get('idDossier')?.clearValidators();
    this.form.get('motif')?.clearValidators();
    this.form.get('idDossier')?.updateValueAndValidity();
    this.form.get('motif')?.updateValueAndValidity();
    this.form.patchValue({ dureeObservation: o.duree, signesVitaux: '', statutObservation: o.statut });
    this.showForm = true;
  }

  protected openDetail(o: Observation): void {
    this.detailItem = o;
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
    this.form.reset({ idDossier: null, motif: '', dureeObservation: '', signesVitaux: '' });
    this.dossierSearchResults = [];
  }

  protected onSubmit(): void {
    if (this.form.invalid || this.submitting) return;
    this.submitting = true;
    const raw = this.form.value;
    
    if (this.formMode === 'create') {
      this.apiService.post('prescripteur/observations', {
        idDossier: raw.idDossier,
        motif: raw.motif,
        dureeObservation: raw.dureeObservation,
        signesVitaux: raw.signesVitaux ? JSON.stringify(raw.signesVitaux) : null,
      }).subscribe({ 
        next: () => {
          this.notification.success('Succès', 'Mise en observation créée avec succès');
          this.closeForm(); 
          this.loading = true; 
          this.loadObservations(); 
        },
        error: (err) => {
          this.notification.error('Erreur', err.error?.message || 'Une erreur est survenue lors de la création de l\'observation');
          this.submitting = false;
        }
      });
    } else if (this.selectedItem) {
      this.apiService.put('prescripteur/observations', this.selectedItem.id, {
        dureeObservation: raw.dureeObservation,
        signesVitaux: raw.signesVitaux ? JSON.stringify(raw.signesVitaux) : null,
        statutObservation: raw.statutObservation || undefined,
      }).subscribe({ 
        next: () => {
          this.notification.success('Succès', 'Mise en observation mise à jour avec succès');
          this.closeForm(); 
          this.loading = true; 
          this.loadObservations(); 
        },
        error: (err) => {
          this.notification.error('Erreur', err.error?.message || 'Une erreur est survenue lors de la mise à jour de l\'observation');
          this.submitting = false;
        }
      });
    }
  }

  protected confirmDelete(o: Observation): void {
    if (window.confirm(`Supprimer l'observation de ${o.patient_nom} ${o.patient_prenom} ?`)) {
      this.apiService.delete('prescripteur/observations', o.id).subscribe({
        next: () => {
          this.notification.success('Succès', 'Mise en observation supprimée avec succès');
          this.loading = true; 
          this.loadObservations(); 
        },
        error: (err) => {
          this.notification.error('Erreur', err.error?.message || 'Une erreur est survenue lors de la suppression de l\'observation');
        }
      });
    }
  }
}
