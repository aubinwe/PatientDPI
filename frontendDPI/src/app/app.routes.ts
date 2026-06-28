import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';

export const routes: Routes = [
  { path: '', loadComponent: () => import('./features/landing/landing.component').then(m => m.LandingComponent) },

  {
    path: 'auth',
    children: [
      { path: 'login', loadComponent: () => import('./features/auth/login/login.component').then(m => m.LoginComponent) },
      { path: 'register', loadComponent: () => import('./features/auth/register/register.component').then(m => m.RegisterComponent) },
    ]
  },

  {
    path: 'patient',
    canActivate: [authGuard, roleGuard(['patient'])],
    loadComponent: () => import('./shared/components/layout/layout.component').then(m => m.LayoutComponent),
    children: [
      { path: 'dashboard', loadComponent: () => import('./features/patient/dashboard/patient-dashboard.component').then(m => m.PatientDashboardComponent) },
      { path: 'dossier', loadComponent: () => import('./features/patient/dossier/dossier.component').then(m => m.DossierComponent) },
      { path: 'informations-medicales', loadComponent: () => import('./features/patient/informations/informations.component').then(m => m.InformationsComponent) },
      { path: 'documents', loadComponent: () => import('./features/patient/documents/documents.component').then(m => m.DocumentsComponent) },
      { path: 'ordonnances', loadComponent: () => import('./features/patient/ordonnances/patient-ordonnances.component').then(m => m.PatientOrdonnancesComponent) },
      { path: 'profil', loadComponent: () => import('./features/patient/profil/profil.component').then(m => m.ProfilComponent) },
    ]
  },

  {
    path: 'gerant',
    canActivate: [authGuard, roleGuard(['gerant', 'prescripteur'])],
    loadComponent: () => import('./shared/components/layout/layout.component').then(m => m.LayoutComponent),
    children: [
      { path: 'dashboard', loadComponent: () => import('./features/gerant/dashboard/gerant-dashboard.component').then(m => m.GerantDashboardComponent) },
      { path: 'dossiers', loadComponent: () => import('./features/gerant/dossiers/dossiers.component').then(m => m.DossiersComponent) },
      { path: 'admissions', loadComponent: () => import('./features/gerant/admission/admission.component').then(m => m.AdmissionComponent) },
      { path: 'references/recues', loadComponent: () => import('./features/gerant/reference/references-recues.component').then(m => m.ReferencesRecuesComponent) },
      { path: 'patients-affectes', loadComponent: () => import('./features/gerant/patients/patients-affectes.component').then(m => m.PatientsAffectesComponent) },
      { path: 'statistiques', loadComponent: () => import('./features/gerant/statistiques/statistiques.component').then(m => m.StatistiquesComponent) },
      { path: 'prescripteurs', loadComponent: () => import('./features/gerant/prescripteurs/prescripteurs.component').then(m => m.GerantPrescripteursComponent) },
    ]
  },

  {
    path: 'prescripteur',
    canActivate: [authGuard, roleGuard(['prescripteur'])],
    loadComponent: () => import('./shared/components/layout/layout.component').then(m => m.LayoutComponent),
    children: [
      { path: 'dashboard', loadComponent: () => import('./features/prescripteur/dashboard/prescripteur-dashboard.component').then(m => m.PrescripteurDashboardComponent) },
      { path: 'consultations', loadComponent: () => import('./features/prescripteur/consultation/consultation.component').then(m => m.ConsultationComponent) },
      { path: 'hospitalisations', loadComponent: () => import('./features/prescripteur/hospitalisation/hospitalisation.component').then(m => m.HospitalisationComponent) },
      { path: 'observations', loadComponent: () => import('./features/prescripteur/observation/observation.component').then(m => m.ObservationComponent) },
      { path: 'references', loadComponent: () => import('./features/prescripteur/reference/reference.component').then(m => m.ReferenceComponent) },
      { path: 'contre-references', loadComponent: () => import('./features/prescripteur/contre-reference/contre-reference.component').then(m => m.ContreReferenceComponent) },
      { path: 'ordonnances', loadComponent: () => import('./features/prescripteur/ordonnances/ordonnances.component').then(m => m.OrdonnancesComponent) },
      { path: 'antecedents', loadComponent: () => import('./features/prescripteur/antecedents/antecedents.component').then(m => m.AntecedentsComponent) },
      { path: 'patients-affectes', loadComponent: () => import('./features/gerant/patients/patients-affectes.component').then(m => m.PatientsAffectesComponent) },
    ]
  },

  {
    path: 'admin',
    canActivate: [authGuard, roleGuard(['administrateur'])],
    loadComponent: () => import('./shared/components/layout/layout.component').then(m => m.LayoutComponent),
    children: [
      { path: 'dashboard', loadComponent: () => import('./features/administrateur/dashboard/admin-dashboard.component').then(m => m.AdminDashboardComponent) },
      { path: 'utilisateurs', loadComponent: () => import('./features/administrateur/utilisateurs/utilisateurs.component').then(m => m.UtilisateursComponent) },
      { path: 'services', loadComponent: () => import('./features/administrateur/services/services.component').then(m => m.ServicesComponent) },
      { path: 'structures', loadComponent: () => import('./features/administrateur/structures/structures.component').then(m => m.StructuresComponent) },
      { path: 'audit', loadComponent: () => import('./features/administrateur/audit/audit.component').then(m => m.AuditComponent) },
      { path: 'rapports', loadComponent: () => import('./features/administrateur/rapports/rapports.component').then(m => m.RapportsComponent) },
    ]
  },

  { path: '**', redirectTo: '' }
];
