import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpParams } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ApiService } from '../../../core/services/api.service';
import { NotificationService } from '../../../core/services/notification.service';

interface ContreReference {
  id: number;
  date: string;
  patient_nom: string;
  patient_prenom: string;
  structure_retour: string;
  statut: string;
}

interface ReferenceOption {
  idReference: number;
  date: string;
}

const mapContreReference = (r: Record<string, unknown>): ContreReference => {
  const dossier = r['dossierPatient'] as Record<string, unknown> | undefined;
  const patient = dossier?.['patient'] as Record<string, unknown> | undefined;
  const user = patient?.['user'] as Record<string, unknown> | undefined;
  return {
    id: r['idReference'] as number ?? r['id_reference'] as number,
    date: r['created_at'] as string ?? '',
    patient_nom: String(user?.['nom'] ?? ''),
    patient_prenom: String(user?.['prenom'] ?? ''),
    structure_retour: r['structureDepart'] as string ?? '',
    statut: r['statut'] as string ?? '',
  };
};

const mapReferenceOption = (r: Record<string, unknown>): ReferenceOption => ({
  idReference: (r['id_reference'] as number) ?? (r['idReference'] as number),
  date: String(r['created_at'] ?? ''),
});

@Component({
  selector: 'app-contre-reference',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './contre-reference.component.html',
  styleUrl: './contre-reference.component.css'
})
export class ContreReferenceComponent implements OnInit {
  private readonly apiService = inject(ApiService);
  private readonly fb = inject(FormBuilder);
  private readonly notification = inject(NotificationService);

  protected loading = true;
  protected error = false;
  protected contreReferences: ContreReference[] = [];
  protected referenceOptions: ReferenceOption[] = [];
  protected showForm = false;
  protected showDetail = false;
  protected selectedItem: ContreReference | null = null;
  protected detailItem: ContreReference | null = null;
  protected submitting = false;

  protected form = this.fb.group({
    idReference: [null as number | null],
    descriptionRef: [''],
    structureDestination: [''],
  });

  ngOnInit(): void {
    this.loadContreReferences();
    this.loadReferenceOptions();
  }

  private loadReferenceOptions(): void {
    this.apiService.getList<ReferenceOption>('prescripteur/references', undefined, mapReferenceOption).subscribe({
      next: (data) => {
        this.referenceOptions = data;
      }
    });
  }

  private loadContreReferences(): void {
    const params = new HttpParams().set('type', 'contre_reference');
    this.apiService.getList<ContreReference>('prescripteur/references', params, mapContreReference).subscribe({
      next: (data) => {
        this.contreReferences = data;
        this.loading = false;
      },
      error: () => {
        this.error = true;
        this.loading = false;
      }
    });
  }

  protected openNewForm(): void {
    this.selectedItem = null;
    this.form.reset({ idReference: null, descriptionRef: '', structureDestination: '' });
    this.showForm = true;
  }

  protected closeForm(): void {
    this.showForm = false;
    this.submitting = false;
    this.selectedItem = null;
    this.form.reset({ idReference: null, descriptionRef: '', structureDestination: '' });
  }

  protected onSubmit(): void {
    if (this.form.invalid || this.submitting) return;
    this.submitting = true;
    const raw = this.form.value;
    
    this.apiService.post('prescripteur/contre-references', {
      idReference: raw.idReference,
      descriptionRef: raw.descriptionRef,
      structureDestination: raw.structureDestination,
    }).subscribe({ 
      next: () => {
        this.notification.success('Succès', 'Contre-référence envoyée avec succès');
        this.closeForm();
        this.loading = true;
        this.loadContreReferences();
      },
      error: (err) => {
        this.notification.error('Erreur', err.error?.message || 'Erreur lors de l\'envoi de la contre-référence');
        this.submitting = false;
      }
    });
  }

  protected openDetail(cr: ContreReference): void {
    this.detailItem = cr;
    this.showDetail = true;
  }

  protected closeDetail(): void {
    this.showDetail = false;
    this.detailItem = null;
  }

  protected genererFiche(cr: ContreReference): void {
    this.apiService.get(`prescripteur/contre-references/${cr.id}/fiche`).subscribe({
      next: () => { this.notification.success('Succès', 'Fiche générée avec succès.'); }
    });
  }
}
