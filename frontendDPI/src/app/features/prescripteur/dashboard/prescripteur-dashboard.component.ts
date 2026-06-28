import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';

interface PrescripteurStats {
  consultationsDuJour: number;
  patientsHospitalises: number;
  misesEnObservation: number;
  referencesEmises: number;
  contreReferences: number;
  consultationsTerminees: number;
}

@Component({
  selector: 'app-prescripteur-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, DatePipe],
  templateUrl: './prescripteur-dashboard.component.html',
  styleUrl: './prescripteur-dashboard.component.css'
})
export class PrescripteurDashboardComponent implements OnInit, OnDestroy {
  private readonly api = inject(ApiService);
  private readonly authService = inject(AuthService);
  private readonly notification = inject(NotificationService);
  private readonly destroy$ = new Subject<void>();

  protected stats: PrescripteurStats = {
    consultationsDuJour: 0,
    patientsHospitalises: 0,
    misesEnObservation: 0,
    referencesEmises: 0,
    contreReferences: 0,
    consultationsTerminees: 0
  };
  protected loading = true;
  protected error = false;
  protected today = new Date();
  protected currentDisponibilite = 'disponible';
  protected updatingDispo = false;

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
    this.api.get<{ data: PrescripteurStats }>('prescripteur/statistiques')
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.stats = res.data;
          this.loading = false;
        },
        error: () => {
          this.error = true;
          this.loading = false;
        }
      });
  }

  protected updateDisponibilite(dispo: string): void {
    this.updatingDispo = true;
    this.api.post<{ data: { disponibilite: string } }>('prescripteur/disponibilite', { disponibilite: dispo })
      .subscribe({
        next: (res) => {
          this.currentDisponibilite = res.data.disponibilite;
          this.updatingDispo = false;
          this.notification.success('Succès', `Statut mis à jour : ${dispo}`);
        },
        error: () => {
          this.updatingDispo = false;
          this.notification.error('Erreur', 'Impossible de mettre à jour le statut.');
        }
      });
  }
}
