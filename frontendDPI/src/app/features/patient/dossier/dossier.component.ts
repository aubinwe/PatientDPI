import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ApiService } from '../../../core/services/api.service';

interface PatientInfo {
  nom: string;
  prenom: string;
  sexe: string;
  telephone: string;
  email: string;
  dateNaissance: string;
  lieuNaissance: string;
  groupeSanguin: string;
}

interface Antecedent {
  idAntecedent: number;
  typeAntecedent: string;
  description: string;
  dateDeclaration: string;
}

interface Consultation {
  idConsultation: number;
  symptome: string;
  diagnostic: string;
  dateConsultation: string;
}

interface DossierData {
  idDossier: number;
  numeroDossier: string;
  dateCreation: string;
  statut: string;
  patient: {
    nom: string;
    prenom: string;
    sexe: string;
    telephone: string;
    email: string;
    dateNaissance: string;
    lieuNaissance: string;
    groupeSanguin: string;
  };
  antecedents: Antecedent[];
  consultations: Consultation[];
}

@Component({
  selector: 'app-dossier',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './dossier.component.html',
  styleUrl: './dossier.component.css'
})
export class DossierComponent implements OnInit {
  private readonly apiService = inject(ApiService);

  protected loading = true;
  protected error = false;
  protected dossier: DossierData | null = null;

  ngOnInit(): void {
    this.apiService.get<{ data: { idDossier: number; numeroDossier: string; dateCreation: string; statut: string; patient: { user: PatientInfo; dateNaissance: string; lieuNaissance: string; groupeSanguin: string }; antecedents: Antecedent[]; consultations: Consultation[] } }>('patient/dossier').subscribe({
      next: (res) => {
        const d = res.data;
        const patientUser = d?.patient?.user;
        const patientData = d?.patient;
        this.dossier = {
          idDossier: d?.idDossier ?? 0,
          numeroDossier: d?.numeroDossier ?? '',
          dateCreation: d?.dateCreation ?? '',
          statut: d?.statut ?? 'actif',
          patient: {
            nom: patientUser?.nom ?? '',
            prenom: patientUser?.prenom ?? '',
            sexe: patientUser?.sexe ?? '',
            telephone: patientUser?.telephone ?? '',
            email: patientUser?.email ?? '',
            dateNaissance: patientData?.dateNaissance ?? '',
            lieuNaissance: patientData?.lieuNaissance ?? '',
            groupeSanguin: patientData?.groupeSanguin ?? '',
          },
          antecedents: d?.antecedents ?? [],
          consultations: d?.consultations ?? [],
        };
        this.loading = false;
      },
      error: () => {
        this.error = true;
        this.loading = false;
      }
    });
  }
}
