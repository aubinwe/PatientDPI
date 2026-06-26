import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpParams } from '@angular/common/http';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ApiService } from '../../../core/services/api.service';

interface ReferenceRecue {
  id: number;
  structure_depart: string;
  patient_nom: string;
  patient_prenom: string;
  urgence: string;
  statut: string;
}

const mapReferenceRecue = (r: Record<string, unknown>): ReferenceRecue => {
  const dossier = r['dossier_patient'] as Record<string, unknown> | undefined;
  const patient = dossier?.['patient'] as Record<string, unknown> | undefined;
  const user = patient?.['user'] as Record<string, unknown> | undefined;
  return {
    id: r['id_reference'] as number ?? r['idReference'] as number,
    structure_depart: r['structure_depart'] as string ?? r['structureDepart'] as string ?? '',
    patient_nom: user?.['nom'] as string ?? '',
    patient_prenom: user?.['prenom'] as string ?? '',
    urgence: r['niveau_urgence'] as string ?? r['niveauUrgence'] as string ?? '',
    statut: r['statut'] as string ?? '',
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

  protected loading = true;
  protected error = false;
  protected references: ReferenceRecue[] = [];
  protected showForm = false;
  protected selectedReference: ReferenceRecue | null = null;
  protected form: FormGroup = this.fb.group({
    statut: ['acceptee', Validators.required],
    motifRefus: ['']
  });
  protected submitting = false;

  ngOnInit(): void {
    this.loadReferences();
  }

  private loadReferences(): void {
    this.loading = true;
    this.error = false;
    const params = new HttpParams().set('statut', 'en_attente');
    this.apiService.getList<ReferenceRecue>('gerant/references', params, mapReferenceRecue).subscribe({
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

  openTraiterForm(r: ReferenceRecue): void {
    this.selectedReference = r;
    this.form.reset({ statut: 'acceptee', motifRefus: '' });
    this.showForm = true;
  }

  closeForm(): void {
    this.showForm = false;
    this.submitting = false;
    this.selectedReference = null;
  }

  onSubmit(): void {
    if (this.form.invalid) return;
    this.submitting = true;
    const refId = this.selectedReference!.id;
    const statut = this.form.value.statut;

    const url = statut === 'refusee'
      ? `gerant/references/${refId}/refuser`
      : `gerant/references/${refId}/accepter`;

    const body: Record<string, unknown> = {};
    if (statut === 'refusee' && this.form.value.motifRefus) {
      body['motifRefus'] = this.form.value.motifRefus;
    }

    this.apiService.post(url, body).subscribe({
      next: () => {
        this.closeForm();
        this.loadReferences();
      },
      error: () => {
        this.submitting = false;
      }
    });
  }
}
