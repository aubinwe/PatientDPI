import { Component, OnInit, OnDestroy, inject, HostListener } from '@angular/core';
import { CommonModule, TitleCasePipe } from '@angular/common';
import { Router, RouterOutlet, RouterLink, RouterLinkActive, NavigationEnd } from '@angular/router';
import { AuthService, AuthUser } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { filter, Subject, takeUntil } from 'rxjs';

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive, TitleCasePipe],
  templateUrl: './layout.component.html',
  styleUrl: './layout.component.css'
})
export class LayoutComponent implements OnInit, OnDestroy {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly notification = inject(NotificationService);
  private readonly destroy$ = new Subject<void>();

  protected currentUser: AuthUser | null = null;
  protected pageTitle = 'Tableau de bord';
  protected sidebarCollapsed = false;
  protected mobileMenuOpen = false;
  protected userMenuOpen = false;

  readonly roleLabels: Record<string, string> = {
    patient: 'Patient',
    gerant: 'Gérant',
    prescripteur: 'Prescripteur',
    administrateur: 'Administrateur',
  };

  ngOnInit(): void {
    this.currentUser = this.authService.getCurrentUser();
    this.setPageTitle(this.router.url);

    this.router.events.pipe(
      filter(e => e instanceof NavigationEnd),
      takeUntil(this.destroy$)
    ).subscribe((e: NavigationEnd) => {
      this.setPageTitle(e.url);
      this.mobileMenuOpen = false;
      this.userMenuOpen = false;
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (!target.closest('#user-menu-toggle') && !target.closest('#user-dropdown')) {
      this.userMenuOpen = false;
    }
  }

  protected get role(): string {
    return this.currentUser?.role ?? '';
  }

  protected get initials(): string {
    const u = this.currentUser;
    if (!u) return '??';
    return (u.prenom?.charAt(0) ?? '').toUpperCase() + (u.nom?.charAt(0) ?? '').toUpperCase();
  }

  protected get fullName(): string {
    const u = this.currentUser;
    return u ? `${u.prenom} ${u.nom}` : '';
  }

  protected toggleCollapse(): void {
    this.sidebarCollapsed = !this.sidebarCollapsed;
  }

  protected toggleMobile(): void {
    this.mobileMenuOpen = !this.mobileMenuOpen;
  }

  protected toggleUserMenu(): void {
    this.userMenuOpen = !this.userMenuOpen;
  }

  protected logout(): void {
    this.userMenuOpen = false;
    this.authService.logout().subscribe({
      next: () => {
        this.notification.success('Succès', 'Déconnexion réussie');
        this.router.navigate(['/auth/login']);
      },
      error: () => {
        this.notification.success('Succès', 'Déconnexion réussie');
        this.router.navigate(['/auth/login']);
      },
    });
  }

  private setPageTitle(url: string): void {
    const map: Record<string, string> = {
      'dashboard': 'Tableau de bord',
      'dossiers': 'Gestion des dossiers',
      'dossier': 'Mon dossier médical',
      'admissions': 'Gestion des admissions',
      'references/recues': 'Références reçues',
      'references': 'Mes références',
      'contre-references': 'Contre-références',
      'patients-affectes': 'Patients affectés',
      'consultations': 'Consultations',
      'hospitalisations': 'Hospitalisations',
      'observations': 'Mises en observation',
      'ordonnances': 'Ordonnances',
      'antecedents': 'Antécédents',
      'informations-medicales': 'Mes informations médicales',
      'utilisateurs': 'Gestion des utilisateurs',
      'services': 'Gestion des services',
      'structures': 'Structures sanitaires',
      'audit': 'Journal d\'audit',
      'rapports': 'Rapports & Statistiques',
      'statistiques': 'Statistiques',
      'profil': 'Mon profil',
      'documents': 'Mes documents',
    };

    for (const [key, title] of Object.entries(map)) {
      if (url.includes(key)) {
        this.pageTitle = title;
        return;
      }
    }
    this.pageTitle = 'Tableau de bord';
  }
}
