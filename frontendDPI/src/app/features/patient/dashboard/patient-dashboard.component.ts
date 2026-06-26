import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { ApiService } from '../../../core/services/api.service';
import { StatCardComponent } from '../../../shared/components/stat-card/stat-card.component';

interface PatientStats {
  consultationsEffectuees: number;
  hospitalisations: number;
  misesEnObservation: number;
  referencesRecues: number;
  documentsDisponibles: number;
}

@Component({
  selector: 'app-patient-dashboard',
  standalone: true,
  imports: [CommonModule, StatCardComponent],
  templateUrl: './patient-dashboard.component.html',
  styleUrl: './patient-dashboard.component.css'
})
export class PatientDashboardComponent implements OnInit {
  protected stats: PatientStats = {
    consultationsEffectuees: 0,
    hospitalisations: 0,
    misesEnObservation: 0,
    referencesRecues: 0,
    documentsDisponibles: 0
  };
  protected loading = true;
  protected error = false;

  constructor(private readonly api: ApiService) {}

  ngOnInit(): void {
    setTimeout(() => { if (this.loading) { this.loading = false; this.error = true; } }, 10000);

    this.api.get<{ data: PatientStats }>('patient/statistiques').subscribe({
      next: (res) => {
        this.stats = res.data;
        this.loading = false;
      },
      error: () => {
        this.error = true;
        this.loading = false;
      },
    });
  }
}
