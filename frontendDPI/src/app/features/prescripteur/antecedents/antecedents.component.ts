import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Subject, debounceTime, distinctUntilChanged, switchMap } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import { NotificationService } from '../../../core/services/notification.service';

interface Antecedent {
  idAntecedent: number;
  idDossier: number;
  idPrescripteur: number;
  typeAntecedent: string;
  description: string;
  dateDeclaration: string;
  createdAt: string;
}

interface DossierResult {
  idDossier: number;
  numeroDossier: string;
  patient: { user: { nom: string; prenom: string } };
}

const TYPE_LABELS: Record<string, string> = {
  medical: 'Médical',
  chirurgical: 'Chirurgical',
  familial: 'Familial',
  allergique: 'Allergique',
  gyneco_obstetrical: 'Gynéco-obstétrical',
};

@Component({
  selector: 'app-antecedents',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './antecedents.component.html',
  styleUrl: './antecedents.component.css'
})
export class AntecedentsComponent implements OnInit {
  private api = inject(ApiService);
  private notification = inject(NotificationService);
  private searchSubject = new Subject<string>();

  protected searchQuery = '';
  protected searchResults: DossierResult[] = [];
  protected searching = false;
  protected selectedDossierId: number | null = null;
  protected selectedDossierNumero = '';

  protected antecedents: Antecedent[] = [];
  protected loadingAntecedents = false;

  ngOnInit(): void {
    this.searchSubject.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      switchMap(q => {
        if (q.length < 2) {
          this.searchResults = [];
          this.searching = false;
          return [];
        }
        this.searching = true;
        return this.api.get<{ data: DossierResult[] }>(`gerant/dossiers/search?q=${q}`);
      }),
    ).subscribe({
      next: (res) => { this.searchResults = res.data ?? []; this.searching = false; },
      error: () => { this.searchResults = []; this.searching = false; },
    });
  }

  protected onSearchInput(): void {
    this.searchSubject.next(this.searchQuery);
  }

  protected selectDossier(d: DossierResult): void {
    this.selectedDossierId = d.idDossier;
    this.selectedDossierNumero = d.numeroDossier;
    this.searchQuery = '';
    this.searchResults = [];
    this.loadAntecedents();
  }

  protected resetSearch(): void {
    this.selectedDossierId = null;
    this.selectedDossierNumero = '';
    this.antecedents = [];
  }

  private loadAntecedents(): void {
    if (!this.selectedDossierId) return;
    this.loadingAntecedents = true;
    this.api.get<{ data: Antecedent[] }>(`prescripteur/antecedents/${this.selectedDossierId}`).subscribe({
      next: (res) => { this.antecedents = res.data ?? []; this.loadingAntecedents = false; },
      error: () => { this.loadingAntecedents = false; },
    });
  }

  protected typeLabel(t: string): string {
    return TYPE_LABELS[t] ?? t;
  }
}
