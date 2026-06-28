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

interface MedicalData {
  patient: PatientInfo;
  antecedents: Antecedent[];
  consultations: Consultation[];
}

@Component({
  selector: 'app-informations',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './informations.component.html',
  styleUrl: './informations.component.css'
})
export class InformationsComponent implements OnInit {
  private readonly apiService = inject(ApiService);

  protected loading = true;
  protected error = false;
  protected info: MedicalData | null = null;

  ngOnInit(): void {
    this.apiService.get<{ data: { patient: { idPatient: number; user: PatientInfo; dateNaissance: string; lieuNaissance: string; groupeSanguin: string }; dossier: { antecedents: Antecedent[]; consultations: Consultation[] } } }>('patient/informations-medicales').subscribe({
      next: (res) => {
        const data = res.data;
        const patientUser = data?.patient?.user;
        this.info = {
          patient: {
            nom: patientUser?.nom ?? '',
            prenom: patientUser?.prenom ?? '',
            sexe: patientUser?.sexe ?? '',
            telephone: patientUser?.telephone ?? '',
            email: patientUser?.email ?? '',
            dateNaissance: data?.patient?.dateNaissance ?? '',
            lieuNaissance: data?.patient?.lieuNaissance ?? '',
            groupeSanguin: data?.patient?.groupeSanguin ?? '',
          },
          antecedents: data?.dossier?.antecedents ?? [],
          consultations: data?.dossier?.consultations ?? [],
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
