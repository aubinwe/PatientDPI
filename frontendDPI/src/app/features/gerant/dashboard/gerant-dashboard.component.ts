import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import { AuthService } from '../../../core/services/auth.service';

interface GerantStats {
  patientsEnAttente: number;
  admissionsDuJour: number;
  referencesRecues: number;
  patientsAffectes: number;
  dossiersCrees: number;
  referencesTraitees: number;
}

@Component({
  selector: 'app-gerant-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, DatePipe],
  templateUrl: './gerant-dashboard.component.html',
  styleUrl: './gerant-dashboard.component.css',
})
export class GerantDashboardComponent implements OnInit, OnDestroy {
  private readonly api = inject(ApiService);
  private readonly authService = inject(AuthService);
  private readonly destroy$ = new Subject<void>();

  protected stats: GerantStats = {
    patientsEnAttente: 0,
    admissionsDuJour: 0,
    referencesRecues: 0,
    patientsAffectes: 0,
    dossiersCrees: 0,
    referencesTraitees: 0,
  };
  protected loading = true;
  protected error = false;
  protected today = new Date();

  protected get currentUser() { return this.authService.getCurrentUser(); }
  protected get fullName() {
    const u = this.currentUser;
    return u ? `${u.prenom} ${u.nom}` : '';
  }

  ngOnInit(): void {
    this.loadStats();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  protected loadStats(): void {
    this.loading = true;
    this.error = false;
    this.api.get<{ data: GerantStats }>('gerant/statistiques')
      .pipe(takeUntil(this.destroy$))
      .subscribe({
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
