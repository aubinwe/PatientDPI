import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpParams } from '@angular/common/http';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ApiService } from '../../../core/services/api.service';
import { NotificationService } from '../../../core/services/notification.service';

interface ReferenceRecue {
  id: number;
  structure_depart: string;
  patient_nom: string;
  patient_prenom: string;
  urgence: string;
  statut: string;
  numeroReference: string;
  description: string;
}

interface ServiceOption {
  idService: number;
  nomService: string;
}

interface PrescripteurOption {
  idPrescripteur: number;
  nom: string;
  prenom: string;
  specialite: string;
  disponibilite: string;
}

const mapReferenceRecue = (r: Record<string, unknown>): ReferenceRecue => {
  const dossier = r['dossierPatient'] as Record<string, unknown> | undefined;
  const patient = dossier?.['patient'] as Record<string, unknown> | undefined;
  const user = patient?.['user'] as Record<string, unknown> | undefined;
  return {
    id: Number(r['idReference'] ?? r['id_reference'] ?? 0),
    structure_depart: String(r['structureDepart'] ?? r['structure_depart'] ?? ''),
    patient_nom: String(user?.['nom'] ?? ''),
    patient_prenom: String(user?.['prenom'] ?? ''),
    urgence: String(r['niveauUrgence'] ?? r['niveau_urgence'] ?? ''),
    statut: String(r['statut'] ?? ''),
    numeroReference: String(r['numeroReference'] ?? ''),
    description: String(r['descriptionRef'] ?? ''),
  };
};

@Component({
  selector: 'app-references-recues',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './references-recues.component.html',
  styleUrl: './references-recues.component.css'
})
export class ReferencesRecuesComponent implements OnInit {
  private readonly apiService = inject(ApiService);
  private readonly fb = inject(FormBuilder);
  private readonly notification = inject(NotificationService);

  protected loading = true;
  protected error = false;
  protected references: ReferenceRecue[] = [];
  protected showDetail = false;
  protected detailItem: ReferenceRecue | null = null;
  protected showTransferForm = false;
  protected transferReference: ReferenceRecue | null = null;
  protected services: ServiceOption[] = [];
  protected prescripteurs: PrescripteurOption[] = [];
  protected submitting = false;

  protected form: FormGroup = this.fb.group({
    idService: [null as number | null, Validators.required],
    idPrescripteur: [null as number | null, Validators.required],
  });

  ngOnInit(): void {
    this.loadReferences();
    this.loadServices();
  }

  private loadReferences(): void {
    this.loading = true;
    this.error = false;
    this.apiService.getList<ReferenceRecue>('gerant/references/recues', undefined, mapReferenceRecue).subscribe({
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

  private loadServices(): void {
    this.apiService.get<{ data: ServiceOption[] }>('gerant/services-liste').subscribe({
      next: (res) => { this.services = res.data ?? []; },
    });
  }

  onServiceChange(): void {
    const idService = this.form.value.idService;
    this.form.patchValue({ idPrescripteur: null });
    this.prescripteurs = [];
    if (!idService) return;
    this.apiService.get<{ data: PrescripteurOption[] }>(`gerant/prescripteurs-disponibles/${idService}`).subscribe({
      next: (res) => { this.prescripteurs = res.data ?? []; },
    });
  }

  openDetail(r: ReferenceRecue): void {
    this.detailItem = r;
    this.showDetail = true;
  }

  closeDetail(): void {
    this.showDetail = false;
    this.detailItem = null;
  }

  openTransferForm(r: ReferenceRecue): void {
    this.transferReference = r;
    this.form.reset({ idService: null, idPrescripteur: null });
    this.prescripteurs = [];
    this.showTransferForm = true;
  }

  closeTransferForm(): void {
    this.showTransferForm = false;
    this.transferReference = null;
    this.submitting = false;
  }

  onTransfer(): void {
    if (this.form.invalid || !this.transferReference) return;
    this.submitting = true;

    this.apiService.post(`gerant/references/${this.transferReference.id}/transferer`, {
      idServiceDestination: this.form.value.idService,
      idPrescripteurDestination: this.form.value.idPrescripteur,
    }).subscribe({
      next: () => {
        this.notification.success('Succès', 'Référence transférée au service et au médecin sélectionnés.');
        this.closeTransferForm();
        this.loadReferences();
      },
      error: (err) => {
        this.notification.error('Erreur', err.error?.message || 'Erreur lors du transfert.');
        this.submitting = false;
      }
    });
  }

  openRefuser(r: ReferenceRecue): void {
    this.transferReference = r;
    this.form.reset({ idService: null, idPrescripteur: null });
    this.showTransferForm = false;
    this.showDetail = false;
  }
}
