import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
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

interface DossierFullInfo {
  idDossier: number;
  numeroDossier: string;
  statut: string;
  dateCreation: string;
  patient: {
    idPatient: number;
    user: { nom: string; prenom: string; sexe: string; telephone: string; email: string; dateNaissance: string };
    lieuNaissance: string;
    dateNaissance: string;
    groupeSanguin: string;
    nomMere: string;
    prenomMere: string;
    nomPere: string;
    prenomPere: string;
  };
  ordonnances: any[];
}

interface OrdonnanceDisplay {
  id: number;
  date: string;
  numero: string;
  prescripteur: string;
  lignes: { medicament: string; posologie: string; frequence: string; duree: string }[];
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
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './antecedents.component.html',
  styleUrl: './antecedents.component.css'
})
export class AntecedentsComponent implements OnInit {
  private api = inject(ApiService);
  private notification = inject(NotificationService);
  private fb = inject(FormBuilder);
  private searchSubject = new Subject<string>();

  protected searchQuery = '';
  protected searchResults: DossierResult[] = [];
  protected searching = false;
  protected selectedDossierId: number | null = null;
  protected selectedDossierNumero = '';

  protected antecedents: Antecedent[] = [];
  protected loadingAntecedents = false;

  protected dossierInfo: DossierFullInfo | null = null;
  protected ordonnances: OrdonnanceDisplay[] = [];

  protected showEditForm = false;
  protected editForm: FormGroup = this.fb.group({
    groupeSanguin: ['', Validators.maxLength(5)],
    lieuNaissance: ['', Validators.maxLength(100)],
    nomMere: ['', Validators.maxLength(100)],
    prenomMere: ['', Validators.maxLength(100)],
    nomPere: ['', Validators.maxLength(100)],
    prenomPere: ['', Validators.maxLength(100)],
  });
  protected savingDossier = false;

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
    this.loadDossierInfo();
  }

  protected resetSearch(): void {
    this.selectedDossierId = null;
    this.selectedDossierNumero = '';
    this.antecedents = [];
    this.dossierInfo = null;
    this.ordonnances = [];
  }

  private loadAntecedents(): void {
    if (!this.selectedDossierId) return;
    this.loadingAntecedents = true;
    this.api.get<{ data: Antecedent[] }>(`prescripteur/antecedents/${this.selectedDossierId}`).subscribe({
      next: (res) => { this.antecedents = res.data ?? []; this.loadingAntecedents = false; },
      error: () => { this.loadingAntecedents = false; },
    });
  }

  private loadDossierInfo(): void {
    if (!this.selectedDossierId) return;
    this.api.get<{ data: DossierFullInfo }>(`prescripteur/dossiers/${this.selectedDossierId}`).subscribe({
      next: (res) => {
        this.dossierInfo = res.data;
        this.mapOrdonnances();
      },
      error: () => {},
    });
  }

  private mapOrdonnances(): void {
    if (!this.dossierInfo?.ordonnances) return;
    this.ordonnances = this.dossierInfo.ordonnances.map(o => ({
      id: o.idOrdonnance,
      date: o.datePrescription || o.created_at,
      numero: o.numeroOrdonnance || '',
      prescripteur: o.prescripteur?.user ? `${o.prescripteur.user.prenom} ${o.prescripteur.user.nom}` : '',
      lignes: (o.lignes || []).map((l: any) => ({
        medicament: l.medicament || '',
        posologie: l.posologie || '',
        frequence: l.frequence || '',
        duree: l.duree || '',
      })),
    }));
  }

  protected openEditDossier(): void {
    if (!this.dossierInfo?.patient) return;
    const p = this.dossierInfo.patient;
    this.editForm.patchValue({
      groupeSanguin: p.groupeSanguin || '',
      lieuNaissance: p.lieuNaissance || '',
      nomMere: p.nomMere || '',
      prenomMere: p.prenomMere || '',
      nomPere: p.nomPere || '',
      prenomPere: p.prenomPere || '',
    });
    this.showEditForm = true;
  }

  protected closeEditDossier(): void {
    this.showEditForm = false;
    this.savingDossier = false;
  }

  protected saveDossier(): void {
    if (!this.selectedDossierId || this.editForm.invalid) return;
    this.savingDossier = true;
    this.api.put('prescripteur/dossiers', this.selectedDossierId, this.editForm.value).subscribe({
      next: () => {
        this.notification.success('Succès', 'Dossier patient mis à jour.');
        this.closeEditDossier();
        this.loadDossierInfo();
      },
      error: (err) => {
        this.notification.error('Erreur', err.error?.message || 'Erreur lors de la mise à jour.');
        this.savingDossier = false;
      },
    });
  }

  protected typeLabel(t: string): string {
    return TYPE_LABELS[t] ?? t;
  }
}
