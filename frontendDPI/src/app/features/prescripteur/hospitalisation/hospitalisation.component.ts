import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { debounceTime, distinctUntilChanged, switchMap, of, finalize } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import { NotificationService } from '../../../core/services/notification.service';

interface Hospitalisation {
  id: number;
  patient_nom: string;
  patient_prenom: string;
  date_debut: string;
  chambre: string;
  lit: string;
  statut: string;
  modeEntree?: string;
  dateEntreePrevue?: string;
  dateSortiePrevue?: string;
  motif?: string;
  numeroDossier?: string;
}

interface DossierResult {
  idDossier: number;
  numeroDossier: string;
  patient: { idPatient: number; user: { nom: string; prenom: string; telephone: string } };
}

const mapHospitalisation = (r: Record<string, unknown>): Hospitalisation => {
  const acte = r['acteMedical'] as Record<string, unknown> | undefined;
  const dossier = acte?.['dossierPatient'] as Record<string, unknown> | undefined;
  const patient = dossier?.['patient'] as Record<string, unknown> | undefined;
  const user = patient?.['user'] as Record<string, unknown> | undefined;
  return {
    id: (r['idHospitalisation'] as number),
    patient_nom: String(user?.['nom'] ?? ''),
    patient_prenom: String(user?.['prenom'] ?? ''),
    date_debut: String(acte?.['dateDebut'] ?? ''),
    chambre: String(r['chambre'] ?? ''),
    lit: String(r['lit'] ?? ''),
    statut: String(r['statutHospi'] ?? ''),
    modeEntree: String(r['modeEntree'] ?? ''),
    dateEntreePrevue: String(r['dateEntreePrevue'] ?? ''),
    dateSortiePrevue: String(r['dateSortiePrevue'] ?? ''),
    motif: String(acte?.['motif'] ?? ''),
    numeroDossier: String(dossier?.['numeroDossier'] ?? ''),
  };
};

@Component({
  selector: 'app-hospitalisation',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './hospitalisation.component.html',
  styleUrl: './hospitalisation.component.css'
})
export class HospitalisationComponent implements OnInit {
  private readonly apiService = inject(ApiService);
  private readonly fb = inject(FormBuilder);
  private readonly notification = inject(NotificationService);

  protected loading = true;
  protected error = false;
  protected hospitalisations: Hospitalisation[] = [];
  protected showForm = false;
  protected showDetail = false;
  protected formMode: 'create' | 'edit' = 'create';
  protected selectedItem: Hospitalisation | null = null;
  protected detailItem: Hospitalisation | null = null;
  protected submitting = false;

  protected form = this.fb.group({
    idDossier: [null as number | null, Validators.required],
    motif: ['', Validators.required],
    chambre: [''],
    lit: [''],
    dateEntreePrevue: [new Date().toISOString().substring(0, 10)],
    dateSortiePrevue: [''],
    modeEntree: ['programmee'],
    statutHospi: [''],
  });

  protected dossierSearchResults: DossierResult[] = [];
  protected dossierSearching = false;
  protected selectedDossierLabel = '';
  protected dossierSearchControl = this.fb.control('');

  ngOnInit(): void {
    this.loadHospitalisations();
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
      next: (res) => {
        this.dossierSearchResults = res.data ?? [];
      },
      error: () => {
        this.dossierSearchResults = [];
      }
    });
  }

  selectDossier(d: DossierResult): void {
    this.form.patchValue({ idDossier: d.idDossier });
    this.selectedDossierLabel = `#${d.numeroDossier} - ${d.patient.user.nom} ${d.patient.user.prenom}`;
    this.dossierSearchControl.setValue('', { emitEvent: false });
    this.dossierSearchResults = [];
  }

  private loadHospitalisations(): void {
    this.apiService.getList<Hospitalisation>('prescripteur/hospitalisations', undefined, mapHospitalisation).subscribe({
      next: (data) => {
        this.hospitalisations = data;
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
    this.form.get('motif')?.setValidators([Validators.required]);
    this.form.get('idDossier')?.updateValueAndValidity();
    this.form.get('motif')?.updateValueAndValidity();
    this.form.reset({
      idDossier: null, motif: '', chambre: '', lit: '',
      dateEntreePrevue: new Date().toISOString().substring(0, 10),
      dateSortiePrevue: '', modeEntree: 'programmee', statutHospi: '',
    });
    this.dossierSearchResults = [];
    this.selectedDossierLabel = '';
    this.showForm = true;
  }

  protected openEditForm(h: Hospitalisation): void {
    this.formMode = 'edit';
    this.selectedItem = h;
    this.form.get('idDossier')?.clearValidators();
    this.form.get('motif')?.clearValidators();
    this.form.get('idDossier')?.updateValueAndValidity();
    this.form.get('motif')?.updateValueAndValidity();
    this.form.patchValue({ statutHospi: h.statut });
    this.showForm = true;
  }

  protected openDetail(h: Hospitalisation): void {
    this.detailItem = h;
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
    this.form.reset({
      idDossier: null, motif: '', chambre: '', lit: '',
      dateEntreePrevue: new Date().toISOString().substring(0, 10),
      dateSortiePrevue: '', modeEntree: 'programmee', statutHospi: '',
    });
    this.dossierSearchResults = [];
  }

  protected onSubmit(): void {
    if (this.form.invalid || this.submitting) return;
    this.submitting = true;
    const raw = this.form.value;
    
    if (this.formMode === 'create') {
      this.apiService.post('prescripteur/hospitalisations', {
        idDossier: raw.idDossier,
        motif: raw.motif,
        chambre: raw.chambre,
        lit: raw.lit,
        dateEntreePrevue: raw.dateEntreePrevue,
        dateSortiePrevue: raw.dateSortiePrevue,
        modeEntree: raw.modeEntree,
      }).subscribe({ 
        next: () => {
          this.notification.success('Succès', 'Hospitalisation créée avec succès');
          this.closeForm(); 
          this.loading = true; 
          this.loadHospitalisations(); 
        },
        error: (err) => {
          this.notification.error('Erreur', err.error?.message || 'Une erreur est survenue lors de la création de l\'hospitalisation');
          this.submitting = false;
        }
      });
    } else if (this.selectedItem) {
      this.apiService.put('prescripteur/hospitalisations', this.selectedItem.id, {
        statutHospi: raw.statutHospi,
      }).subscribe({ 
        next: () => {
          this.notification.success('Succès', 'Hospitalisation mise à jour avec succès');
          this.closeForm(); 
          this.loading = true; 
          this.loadHospitalisations(); 
        },
        error: (err) => {
          this.notification.error('Erreur', err.error?.message || 'Une erreur est survenue lors de la mise à jour de l\'hospitalisation');
          this.submitting = false;
        }
      });
    }
  }

  protected confirmDelete(h: Hospitalisation): void {
    if (window.confirm(`Supprimer l'hospitalisation de ${h.patient_nom} ${h.patient_prenom} ?`)) {
      this.apiService.delete('prescripteur/hospitalisations', h.id).subscribe({
        next: () => {
          this.notification.success('Succès', 'Hospitalisation supprimée avec succès');
          this.loading = true; 
          this.loadHospitalisations(); 
        },
        error: (err) => {
          this.notification.error('Erreur', err.error?.message || 'Une erreur est survenue lors de la suppression de l\'hospitalisation');
        }
      });
    }
  }
}
