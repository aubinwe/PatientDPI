import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ApiService } from '../../../core/services/api.service';

interface MedicalInfo {
  allergies: Array<{ allergene: string; reaction: string; gravite: string }>;
  traitements: Array<{ medicament: string; posologie: string; date_debut: string }>;
  vaccinations: Array<{ vaccin: string; date: string; rappel: string }>;
  pathologies: Array<{ nom: string; diagnostic: string; date: string }>;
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
  protected info: MedicalInfo | null = null;

  ngOnInit(): void {
    this.apiService.get<MedicalInfo>('patient/informations-medicales').subscribe({
      next: (data) => {
        this.info = data;
        this.loading = false;
      },
      error: () => {
        this.error = true;
        this.loading = false;
      }
    });
  }
}
