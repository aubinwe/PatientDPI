import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ApiService } from '../../../core/services/api.service';
import { NotificationService } from '../../../core/services/notification.service';

interface OrdonnanceLigne {
  medicament: string;
  posologie: string;
  frequence: string;
  duree: string;
  voieAdministration: string;
}

interface OrdonnanceItem {
  idOrdonnance: number;
  numeroOrdonnance: string;
  datePrescription: string;
  instructions: string;
  lignes: OrdonnanceLigne[];
  prescripteur_nom: string;
  prescripteur_prenom: string;
}

@Component({
  selector: 'app-patient-ordonnances',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title"><i class="fas fa-prescription"></i> Mes Ordonnances</h1>
        <p class="page-subtitle">Consultez et téléchargez vos ordonnances médicales</p>
      </div>
    </div>

    @if (loading) {
      <div class="loading-state"><i class="fas fa-spinner fa-spin"></i> Chargement...</div>
    } @else if (ordonnances.length === 0) {
      <div class="card">
        <div class="empty-state">
          <i class="fas fa-prescription"></i>
          <p>Aucune ordonnance disponible.</p>
        </div>
      </div>
    } @else {
      <div class="ordonnances-list">
        @for (ord of ordonnances; track ord.idOrdonnance) {
          <div class="ordonnance-card">
            <div class="ord-header">
              <div class="ord-title">
                <i class="fas fa-file-prescription"></i>
                <strong>Ordonnance N° {{ ord.numeroOrdonnance }}</strong>
              </div>
              <span class="ord-date">{{ ord.datePrescription | date:'dd/MM/yyyy' }}</span>
            </div>
            <div class="ord-body">
              <div class="ord-info">
                <span class="ord-label">Prescripteur :</span>
                <span>Dr. {{ ord.prescripteur_prenom }} {{ ord.prescripteur_nom }}</span>
              </div>
              @if (ord.instructions) {
                <div class="ord-info">
                  <span class="ord-label">Instructions :</span>
                  <span>{{ ord.instructions }}</span>
                </div>
              }
              @if (ord.lignes.length > 0) {
                <div class="ord-medications">
                  <span class="ord-label">Médicaments :</span>
                  <div class="med-list">
                    @for (l of ord.lignes; track $index) {
                      <div class="med-item">
                        <span class="med-name">{{ l.medicament }}</span>
                        <span class="med-detail">{{ l.posologie }} — {{ l.frequence }} — {{ l.duree }}</span>
                      </div>
                    }
                  </div>
                </div>
              }
            </div>
            <div class="ord-footer">
              <button class="btn btn-primary btn-sm" (click)="downloadPdf(ord.idOrdonnance)">
                <i class="fas fa-download"></i> Télécharger PDF
              </button>
            </div>
          </div>
        }
      </div>
    }
  `,
  styles: [`
    .ordonnances-list { display: flex; flex-direction: column; gap: 16px; }
    .ordonnance-card {
      background: white; border: 1px solid #e5e7eb; border-radius: 12px;
      overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.06);
    }
    .ord-header {
      display: flex; justify-content: space-between; align-items: center;
      padding: 14px 18px; background: #f8fafc; border-bottom: 1px solid #e5e7eb;
    }
    .ord-title { display: flex; align-items: center; gap: 8px; }
    .ord-title i { color: #166534; }
    .ord-date { font-size: 13px; color: #6b7280; }
    .ord-body { padding: 14px 18px; }
    .ord-info { margin-bottom: 6px; font-size: 13px; }
    .ord-label { font-weight: 600; color: #6b7280; margin-right: 4px; }
    .ord-medications { margin-top: 10px; }
    .med-list { margin-top: 6px; }
    .med-item {
      display: flex; justify-content: space-between; align-items: center;
      padding: 8px 12px; background: #f8fafc; border-radius: 6px; margin-bottom: 4px;
    }
    .med-name { font-weight: 600; font-size: 13px; color: #1a1a1a; }
    .med-detail { font-size: 12px; color: #6b7280; }
    .ord-footer {
      padding: 10px 18px; border-top: 1px solid #f1f5f9; text-align: right;
    }
    .empty-state { padding: 40px; text-align: center; color: #9ca3af; }
    .empty-state i { font-size: 32px; margin-bottom: 10px; display: block; }
  `]
})
export class PatientOrdonnancesComponent implements OnInit {
  private api = inject(ApiService);
  private notification = inject(NotificationService);

  loading = true;
  ordonnances: OrdonnanceItem[] = [];

  ngOnInit(): void {
    this.api.get<{ data: any[] }>('patient/ordonnances').subscribe({
      next: (res) => {
        this.ordonnances = (res.data ?? []).map(o => ({
          idOrdonnance: o.idOrdonnance,
          numeroOrdonnance: o.numeroOrdonnance ?? '',
          datePrescription: o.datePrescription ?? o.created_at ?? '',
          instructions: o.instructions ?? '',
          lignes: (o.lignes ?? []).map((l: any) => ({
            medicament: l.medicament ?? '',
            posologie: l.posologie ?? '',
            frequence: l.frequence ?? '',
            duree: l.duree ?? '',
            voieAdministration: l.voieAdministration ?? '',
          })),
          prescripteur_nom: o.prescripteur?.gerant?.user?.nom ?? '',
          prescripteur_prenom: o.prescripteur?.gerant?.user?.prenom ?? '',
        }));
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.notification.error('Erreur', 'Impossible de charger les ordonnances.');
      }
    });
  }

  downloadPdf(id: number): void {
    this.api.downloadBlob(`patient/ordonnances/${id}/pdf`).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `ordonnance-${id}.pdf`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => window.URL.revokeObjectURL(url), 1000);
      },
      error: () => {
        this.notification.error('Erreur', 'Impossible de télécharger le PDF.');
      }
    });
  }
}
