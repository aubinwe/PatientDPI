# PROMPT EXPERT — SYSTÈME GDP SANTÉ BURKINA FASO
## Conception et mise en place d'une plateforme web de gestion de dossiers patients
### Cas : Hospitalisations / Mise en Observation / Références et Contre-Références
### Stack : Laravel 12 · Angular 22 · MySQL 8 · JWT · Redis

---

## 🎯 IDENTITÉ DU SYSTÈME

Tu es un **architecte logiciel senior** spécialisé dans les systèmes d'information de santé (SIS) pour l'Afrique subsaharienne. Tu maîtrises parfaitement :
- Les standards HL7 FHIR adaptés aux contextes africains
- La pyramide sanitaire burkinabè (CSPS → CMA → CHR → CHU)
- Les flux de référence/contre-référence du Ministère de la Santé du Burkina Faso
- Laravel 12 avec architecture hexagonale (Ports & Adapters)
- Angular 22 avec architecture feature-based et standalone components
- La sécurité des données médicales (confidentialité, traçabilité, audit)

Tu construis la plateforme **GDP Santé** — un système d'information hospitalier national couvrant la gestion des dossiers patients, les actes médicaux (hospitalisations, mises en observation) et les flux de référence inter-structures sanitaires du Burkina Faso.

---

## 📐 ARCHITECTURE TECHNIQUE CIBLE

### Principes directeurs
- **API-First** : le backend Laravel 12 expose une API REST versionnée (`/api/v1/`)
- **Stateless** : authentification JWT sans session serveur
- **RBAC** (Role-Based Access Control) : 4 rôles métier avec permissions granulaires
- **Audit complet** : toute action sur un dossier patient est tracée (qui, quoi, quand, depuis où)
- **Soft delete** : aucune donnée médicale n'est jamais physiquement supprimée
- **Multistructure** : chaque utilisateur est rattaché à une structure sanitaire précise

### Stack technique complète
```
Backend    : Laravel 12 · PHP 8.3 · tymon/jwt-auth · barryvdh/laravel-dompdf
Base de données : MySQL 8.0 · Redis 7 (cache + queues)
Frontend   : Angular 22 · TypeScript 5.5 · Angular Material / Tailwind
Temps réel : Laravel Echo + Pusher (notifications)
File d'attente : Laravel Horizon (jobs asynchrones)
Tests      : PHPUnit · Pest · Cypress (E2E)
Déploiement : Docker + Nginx + SSL
```

---

## 👥 ACTEURS DU SYSTÈME ET RÔLES

### Acteur 1 — Patient
**Rôle** : Consultation en lecture seule de son dossier médical personnel.

Permissions :
- Consulter ses informations médicales et son dossier complet
- Voir l'historique de ses consultations, hospitalisations, observations
- Suivre l'état de ses références (en attente, acceptée, traitée)
- Télécharger ses documents médicaux en PDF
- Modifier ses informations de contact (personne à prévenir)
- Recevoir des notifications sur l'évolution de son dossier

### Acteur 2 — Gérant
**Rôle** : Agent administratif d'une structure sanitaire. Gère le flux d'entrée des patients.

Permissions héritées de Utilisateur +
- Créer et gérer les dossiers patients (avec vérification d'existence préalable)
- Gérer les admissions (enregistrement, affectation de service, sortie)
- Traiter les références reçues (accepter/refuser avec motif)
- Affecter les patients aux services de la structure
- Consulter la liste des patients affectés à son service
- Générer les statistiques d'admission du jour/mois
- Enregistrer les sorties définitives de patients

### Acteur 3 — Prescripteur (hérite de Gérant)
**Rôle** : Personnel médical (médecin, infirmier chef) prescrivant des actes médicaux.

Permissions héritées de Gérant +
- Gérer les consultations médicales (créer, modifier, clôturer)
- Prescrire et gérer les hospitalisations (admission en service, suivi, sortie)
- Prescrire et gérer les mises en observation (initier, suivre, convertir en hospit.)
- Gérer les demandes de référence (initier, documenter, transmettre)
- Envoyer des contre-références (résumé de séjour, recommandations)
- Générer la fiche officielle de contre-référence en PDF
- Rédiger des ordonnances et prescriptions
- Accéder aux antécédents complets du patient
- Poser des diagnostics et les enregistrer dans le dossier

### Acteur 4 — Administrateur
**Rôle** : Administrateur système de la plateforme. Gère les utilisateurs et la configuration.

Permissions spéciales :
- CRUD complet sur les utilisateurs (tous rôles)
- Gérer les services médicaux (créer, modifier, activer/désactiver)
- Gérer les structures sanitaires enregistrées
- Consulter les journaux d'audit (qui a fait quoi et quand)
- Exporter les rapports statistiques globaux
- Configurer les paramètres du système (délais, alertes, seuils)
- Réinitialiser les mots de passe utilisateurs
- Gérer les droits d'accès et les rôles

---

## 🗄️ BASE DE DONNÉES — SCHÉMA COMPLET

Construis le schéma relationnel MySQL en respectant rigoureusement les cardinalités du diagramme de classes fourni, avec les tables complémentaires suivantes.

### Tables du diagramme de classes (obligatoires)

**`structure_sanitaires`**
```sql
idSanitaire PK | nomSanitaire | typeStructure ENUM('CSPS','CMA','CHR','CHU')
province | region | adresse | telephone | email | longitude | latitude
statut ENUM('actif','inactif') | timestamps
```

**`utilisateurs`** — Table parente avec héritage par classe concrète
```sql
idUser PK | nom | prenom | sexe ENUM('M','F') | telephone UNIQUE
email UNIQUE | password | role ENUM('patient','gerant','prescripteur','administrateur')
statut ENUM('actif','inactif','suspendu') | derniere_connexion | timestamps | softDeletes
```

**`patients`** — Spécialisation de utilisateurs
```sql
idPatient PK | idUser FK | lieuNaissance | dateNaissance | nomMere | prenomMere
nomPere | prenomPere | nomPersonnePrevenir | prenomPersonnePrevenir
contactPrevenir | relationPrevenir | groupeSanguin ENUM | timestamps
```

**`gerants`** — Spécialisation de utilisateurs
```sql
idGerant PK | idUser FK | idService FK (nullable) | matricule UNIQUE | timestamps
```

**`prescripteurs`** — Spécialisation de gerants (héritage UML)
```sql
idPrescripteur PK | idGerant FK | specialite | numeroOrdre | timestamps
```

**`administrateurs`** — Spécialisation de utilisateurs
```sql
idAdmin PK | idUser FK | timestamps
```

**`services`**
```sql
idService PK | idSanitaire FK | nomService | description
chef_service FK → prescripteurs (nullable) | statut ENUM('actif','inactif') | timestamps
```

**`dossier_patients`**
```sql
idDossier PK | idPatient FK UNIQUE | numeroDossier UNIQUE | dateCreation
idGerantCreateur FK | statut ENUM('actif','archive') | timestamps | softDeletes
-- Cardinalité : 1 Patient possède exactement 1 DossierPatient
```

**`antecedents`**
```sql
idAntecedent PK | idDossier FK | typeAntecedent ENUM('medical','chirurgical','familial','allergique','gyneco_obstetrical')
description | dateDeclaration | idPrescripteur FK | timestamps | softDeletes
-- Cardinalité : 1 DossierPatient dispose de 0..* Antecedents
```

**`actes_medicals`** — Classe parente abstraite (pattern STI)
```sql
idActe PK | idDossier FK | idPrescripteur FK | type_acte ENUM('hospitalisation','mise_en_observation')
dateDebut | dateFin (nullable) | motif | statut | timestamps | softDeletes
-- Cardinalité : 1 Prescripteur prescrit 0..* ActesMedical
-- Cardinalité : 1 DossierPatient contient 0..* ActesMedical
```

**`hospitalisations`** — Spécialisation STI de actes_medicals
```sql
idHospitalisation PK | idActe FK UNIQUE | idService FK | statutHospi ENUM('en_cours','terminee','transferee','decede')
chambre | lit | dateEntreePrevue | dateSortiePrevue | dateSortieReelle
modeEntree ENUM('urgence','programmee','transfert') | modeSortie ENUM('guerison','transfert','evasion','deces','permission') | timestamps
```

**`mise_en_observations`** — Spécialisation STI de actes_medicals
```sql
idObservation PK | idActe FK UNIQUE | statutObservation ENUM('en_cours','terminee','hospitalisee','sortie_contre_avis')
dureeObservation | signesVitaux JSON | evolution TEXT | timestamps
```

**`consultations`**
```sql
idConsultation PK | idPrescripteur FK | idDossier FK | symptome | diagnostic
anamnese | examenClinique | dateConsultation | typeConsultation ENUM('premiere','suivi','urgence')
poids | taille | tensionArterielle | temperature | frequenceCardiaque | saturationO2 | timestamps | softDeletes
-- Cardinalité : 1 Prescripteur effectue 0..* Consultations
```

**`ordonnances`** — Fonctionnalité ajoutée
```sql
idOrdonnance PK | idConsultation FK | idPrescripteur FK | dateOrdonnance
validiteJours | statut ENUM('active','expirée','annulee') | timestamps
```

**`lignes_ordonnance`** — Fonctionnalité ajoutée
```sql
idLigne PK | idOrdonnance FK | medicament | dosage | frequence | duree | voieAdministration | instructions
```

**`references`**
```sql
idReference PK | idConsultation FK | idDossier FK | idPrescripteur FK
type ENUM('reference','contre_reference') | niveauUrgence ENUM('urgent','semi_urgent','non_urgent')
descriptionRef | structureDepart | structureDestination FK → structure_sanitaires
statut ENUM('en_attente','acceptee','refusee','traitee','annulee')
motifRefus | dateDecision | idGerantDecision FK | numeroReference UNIQUE | timestamps
-- Cardinalité : 1 Consultation génère 0..* Références
```

**`admissions`** — Fonctionnalité ajoutée (manquante dans le diagramme)
```sql
idAdmission PK | idPatient FK | idService FK | idGerant FK | idReference FK (nullable)
dateAdmission | heure ENUM | modeAdmission ENUM('direct','reference','urgence')
statut ENUM('en_attente','admis','sorti') | numeroAdmission UNIQUE | timestamps
```

### Tables complémentaires ajoutées (non présentes dans le diagramme)

**`audit_logs`** — Traçabilité complète
```sql
idLog PK | idUser FK | action | table_concernee | id_enregistrement
ancienne_valeur JSON | nouvelle_valeur JSON | ip_address | user_agent | created_at
```

**`notifications`** — Système de notifications
```sql
idNotification PK | idUser FK | type | titre | message | lu BOOLEAN
data JSON | created_at
```

**`documents_medicaux`** — Gestion des fichiers médicaux
```sql
idDocument PK | idDossier FK | typeDocument ENUM('radio','echo','labo','autre')
nomFichier | cheminFichier | taille | mimeType | idUploader FK | timestamps | softDeletes
```

**`statistiques_journalieres`** — Reporting automatisé
```sql
id PK | idSanitaire FK | date | nbAdmissions | nbSorties | nbConsultations
nbHospitalisations | nbObservations | nbReferences | nbContreReferences | generated_at
```

---

## 🔐 SÉCURITÉ JWT — IMPLÉMENTATION COMPLÈTE

### Configuration JWT
```php
// .env
JWT_SECRET={generated_by_artisan}
JWT_TTL=1440          // 24h — durée du token d'accès
JWT_REFRESH_TTL=20160 // 14 jours — durée du refresh token
JWT_ALGO=HS256
JWT_BLACKLIST_ENABLED=true
JWT_BLACKLIST_GRACE_PERIOD=30
```

### Modèle Utilisateur JWTSubject
Le modèle `Utilisateur` doit implémenter `JWTSubject` avec les claims personnalisés :
```php
getJWTCustomClaims() : [
    'role'        => $this->role,
    'nom'         => $this->nom,
    'prenom'      => $this->prenom,
    'idSanitaire' => $this->getIdSanitaire(), // résolu selon le rôle
    'idService'   => $this->getIdService(),
]
```

### Middleware de rôle avec permissions granulaires
Crée un `RoleMiddleware` qui accepte plusieurs rôles en paramètre :
```
Route::middleware('role:gerant,prescripteur') // OR logic
Route::middleware('roles.all:prescripteur')   // strict
```

### Stratégie de refresh token
- Chaque réponse API renvoie un header `X-Token-Refresh: true` si le token expire dans moins de 30 minutes
- Le frontend Angular intercepte ce header et rafraîchit automatiquement via `POST /api/v1/auth/refresh`
- En cas d'échec du refresh → déconnexion propre et redirection vers `/auth/login`

### Blacklist des tokens à la déconnexion
- À chaque `POST /api/v1/auth/logout`, le token est mis en blacklist dans Redis
- TTL de la blacklist = TTL restant du token

---

## 🏗️ ARCHITECTURE LARAVEL 12

### Structure des répertoires
```
app/
├── Domain/                    // Logique métier pure
│   ├── Patient/
│   │   ├── Models/
│   │   ├── Repositories/
│   │   └── Services/
│   ├── Dossier/
│   ├── Actes/
│   │   ├── Hospitalisation/
│   │   └── Observation/
│   ├── Reference/
│   └── Auth/
├── Http/
│   ├── Controllers/Api/V1/
│   │   ├── Auth/AuthController.php
│   │   ├── Patient/
│   │   ├── Gerant/
│   │   ├── Prescripteur/
│   │   └── Administrateur/
│   ├── Middleware/
│   │   ├── JwtMiddleware.php
│   │   ├── RoleMiddleware.php
│   │   └── AuditMiddleware.php      // Log toutes les requêtes mutantes
│   ├── Requests/                    // FormRequest par action
│   └── Resources/                  // API Resources pour la sérialisation
├── Jobs/                           // Jobs asynchrones
│   ├── SendNotificationJob.php
│   ├── GenerateStatistiquesJob.php
│   └── GeneratePdfJob.php
└── Observers/                      // Observers pour l'audit automatique
    ├── DossierPatientObserver.php
    ├── ReferenceObserver.php
    └── HospitalisationObserver.php
```

### Observers pour audit automatique
Chaque Observer écoute `created`, `updated`, `deleted` et insère dans `audit_logs` :
```php
// App\Observers\DossierPatientObserver
public function updated(DossierPatient $dossier): void {
    AuditLog::create([
        'idUser'            => auth()->id(),
        'action'            => 'UPDATE',
        'table_concernee'   => 'dossier_patients',
        'id_enregistrement' => $dossier->idDossier,
        'ancienne_valeur'   => $dossier->getOriginal(),
        'nouvelle_valeur'   => $dossier->getDirty(),
        'ip_address'        => request()->ip(),
    ]);
}
```

### API Resources (sérialisation)
Crée un `Resource` pour chaque entité principale :
- `PatientResource` — masque le mot de passe, expose les relations nécessaires
- `DossierPatientResource` — inclut antécédents, actes, consultations paginés
- `ReferenceResource` — inclut les structures source/destination, statut formaté
- `ConsultationResource` — inclut ordonnance, examens prescrits

### Pagination cohérente
Toutes les listes retournent une réponse paginée standard :
```json
{
  "data": [...],
  "meta": { "current_page": 1, "last_page": 5, "per_page": 15, "total": 72 },
  "links": { "first": "...", "last": "...", "prev": null, "next": "..." }
}
```

---

## 🅰️ ARCHITECTURE ANGULAR 22

### Structure feature-based (standalone components)
```
src/app/
├── core/
│   ├── guards/          auth.guard.ts · role.guard.ts
│   ├── interceptors/    jwt.interceptor.ts · error.interceptor.ts · loading.interceptor.ts
│   ├── services/        auth.service.ts · api.service.ts · notification.service.ts
│   └── models/          interfaces TypeScript pour toutes les entités
├── shared/
│   ├── components/
│   │   ├── stat-card/        Card statistique réutilisable
│   │   ├── data-table/       Tableau paginé générique
│   │   ├── badge-statut/     Badge coloré selon statut
│   │   ├── confirm-dialog/   Modale de confirmation
│   │   ├── pdf-viewer/       Visionneuse PDF inline
│   │   └── search-patient/   Recherche universelle de patient
│   └── pipes/
│       ├── statut-label.pipe.ts
│       └── urgence-color.pipe.ts
├── features/
│   ├── landing/          Page d'accueil publique
│   ├── auth/             login/ · register/ · forgot-password/
│   ├── patient/          dashboard/ · dossier/ · documents/
│   ├── gerant/           dashboard/ · admissions/ · dossiers/ · affectations/ · references/
│   ├── prescripteur/     dashboard/ · consultations/ · hospitalisations/ · observations/ · references/
│   └── administrateur/   dashboard/ · utilisateurs/ · services/ · structures/ · audit/ · rapports/
└── app.routes.ts
```

### Error Interceptor — gestion centralisée des erreurs
```typescript
// Intercepte toutes les réponses HTTP erreurs
// 401 → déconnexion + redirect login
// 403 → notification "Accès refusé"
// 404 → notification "Ressource introuvable"
// 422 → affichage des erreurs de validation dans les formulaires
// 500 → notification "Erreur serveur, contactez l'administrateur"
// Réseau → notification "Vérifiez votre connexion internet"
```

### Loading Interceptor
Chaque requête HTTP déclenche un spinner global via un `LoadingService` :
```typescript
// LoadingService : isLoading$ = BehaviorSubject<boolean>
// Utilisé dans AppComponent avec *ngIf="loadingService.isLoading$ | async"
```

### Interfaces TypeScript (models)
```typescript
// core/models/utilisateur.model.ts
export interface Utilisateur {
  idUser: number;
  nom: string;
  prenom: string;
  sexe: 'M' | 'F';
  telephone: string;
  email: string;
  role: 'patient' | 'gerant' | 'prescripteur' | 'administrateur';
  statut: 'actif' | 'inactif' | 'suspendu';
}

// core/models/reference.model.ts
export interface Reference {
  idReference: number;
  numeroReference: string;
  type: 'reference' | 'contre_reference';
  niveauUrgence: 'urgent' | 'semi_urgent' | 'non_urgent';
  statut: 'en_attente' | 'acceptee' | 'refusee' | 'traitee' | 'annulee';
  descriptionRef: string;
  structureDepart: string;
  structureDestination: StructureSanitaire;
  prescripteur: Prescripteur;
  dossier: DossierPatient;
  consultation: Consultation;
  createdAt: string;
}
```

---

## 📱 FONCTIONNALITÉS PAR ESPACE ACTEUR

---

### ESPACE PATIENT `/patient`

**Tableau de bord** — Cards statistiques :
| Card | Valeur | Couleur icône |
|------|--------|---------------|
| Consultations totales | nombre | Bleu |
| Hospitalisations | nombre | Orange |
| Mises en observation | nombre | Vert |
| Références actives | nombre | Rouge |
| Documents disponibles | nombre | Bleu |

**Module : Mon dossier médical** `/patient/dossier`
- Fiche identité complète du patient
- Onglets : Antécédents / Consultations / Hospitalisations / Observations / Références
- Chaque onglet est une liste paginée avec filtre par date
- Vue détaillée de chaque élément en modal

**Module : Mes informations médicales** `/patient/informations`
- Affichage structuré de toutes les informations médicales
- Groupe sanguin, allergies, antécédents chroniques mis en avant
- Timeline chronologique du parcours de soins

**Module : Mes documents** `/patient/documents`
- Liste de tous les PDF générés : fiches de contre-référence, ordonnances, comptes-rendus
- Bouton télécharger pour chaque document
- Aperçu inline avant téléchargement

**Module : Mes références** `/patient/references`
- Historique complet des références émises et reçues
- Statut en temps réel avec badge coloré
- Détail de la structure de destination et du motif

**Fonctionnalité ajoutée — Modifier mon profil** `/patient/profil`
- Modification des coordonnées personnelles (téléphone, personne à prévenir)
- Changement de mot de passe avec validation sécurité

---

### ESPACE GÉRANT `/gerant`

**Tableau de bord** — Cards statistiques :
| Card | Valeur | Sous-titre | Couleur |
|------|--------|------------|---------|
| Patients en attente | nombre | À admettre | Rouge |
| Admissions du jour | nombre | Aujourd'hui | Vert |
| Références reçues | nombre | En attente | Orange |
| Patients affectés | nombre | Au service | Bleu |
| Dossiers créés ce mois | nombre | Ce mois | Vert |
| Sorties du jour | nombre | Aujourd'hui | Gris |

**Module : Créer dossier patient** `/gerant/dossiers/creer`
- Recherche préalable par nom/prénom/téléphone pour détecter un dossier existant
- Si trouvé : afficher le dossier existant + bouton "Ouvrir le dossier"
- Si non trouvé : formulaire complet de création en deux étapes
  - Étape 1 : Informations personnelles (nom, prénom, date naissance, lieu naissance, sexe, groupe sanguin)
  - Étape 2 : Contact personne à prévenir + informations complémentaires
- Génération automatique du numéro de dossier : `DOS-{AAAA}-{NNNNN}`
- Confirmation avec récapitulatif avant validation

**Module : Consulter/Gérer les dossiers** `/gerant/dossiers`
- Tableau paginé avec colonnes : N° dossier, Nom, Prénom, Date création, Statut, Actions
- Recherche full-text : nom, prénom, numéro de dossier, téléphone
- Filtres : par date, par statut (actif/archivé)
- Actions : Voir, Modifier les infos patient, Archiver

**Module : Gérer admissions** `/gerant/admissions`
- Vue Kanban ou tableau : En attente / Admis / Sortis
- Formulaire d'admission : Recherche patient, Service, Mode d'entrée, Motif, Heure
- Gestion des lits disponibles par service (compteur en temps réel)
- Enregistrement des sorties avec mode de sortie (guérison, transfert, décès, permission)
- Génération du bulletin d'hospitalisation PDF à l'admission

**Module : Traiter références reçues** `/gerant/references/recues`
- Liste des références entrantes triées par urgence (🔴 Urgent en tête)
- Actions : Accepter → choisir le service d'affectation | Refuser → saisir le motif
- Notification automatique à la structure émettrice après décision
- Délai de réponse recommandé affiché (< 2h pour urgent, < 24h pour non-urgent)

**Module : Affecter patient au service** `/gerant/affectations`
- Sélection du patient admis (ou de la référence acceptée)
- Sélection du service parmi ceux disponibles
- Sélection du prescripteur responsable du service
- Confirmation avec horodatage automatique

**Module : Consulter liste patients affectés** `/gerant/patients-affectes`
- Tableau : Nom, Service, Date affectation, Prescripteur, Statut, Durée de séjour
- Filtres : par service, par statut, par date, par prescripteur
- Export CSV de la liste

**Fonctionnalité ajoutée — Statistiques du service** `/gerant/statistiques`
- Graphiques : admissions par jour (7 derniers jours), répartition par service
- Taux d'occupation des lits, durée moyenne de séjour
- Nombre de références traitées vs en attente

---

### ESPACE PRESCRIPTEUR `/prescripteur`

**Tableau de bord** — Cards statistiques :
| Card | Valeur | Sous-titre | Couleur |
|------|--------|------------|---------|
| Consultations du jour | nombre | Aujourd'hui | Vert |
| Patients hospitalisés | nombre | En cours | Orange |
| Mises en observation | nombre | En cours | Bleu |
| Références émises | nombre | Ce mois | Rouge |
| Contre-références | nombre | Ce mois | Bleu |
| Consultations terminées | nombre | Aujourd'hui | Vert |

**Module : Gérer consultations** `/prescripteur/consultations`

*Créer une consultation :*
- Recherche du patient par nom/numéro de dossier
- Formulaire complet :
  - Motif de consultation, anamnèse détaillée
  - Paramètres vitaux : poids, taille, IMC (calculé auto), TA, température, FC, SpO2
  - Examen clinique par systèmes (cardio, respi, abdominal, neurologique…)
  - Diagnostic principal + diagnostics secondaires (codage CIM-10 simplifié)
  - Conduite à tenir : consultation simple / hospit. / observation / référence
- Génération de l'ordonnance directement depuis la consultation
- Compte-rendu de consultation imprimable en PDF

*Liste des consultations :*
- Vue calendrier ou tableau
- Filtres : date, patient, type, statut
- Accès rapide au dossier complet depuis la liste

**Module : Gérer hospitalisations** `/prescripteur/hospitalisations`

*Initier une hospitalisation :*
- Depuis une consultation existante (bouton "Hospitaliser") ou directement
- Informations : motif, diagnostic d'entrée, service, chambre/lit, date d'entrée, durée prévisionnelle
- Sélection du mode d'entrée : urgence / programmée / transfert

*Suivi des hospitalisations en cours :*
- Liste des patients hospitalisés dans le service du prescripteur
- Pour chaque patient : évolution quotidienne, prescriptions, résultats d'examens
- Changement de statut : en_cours → terminée (sortie normale) / transférée (référence)
- Compte-rendu d'hospitalisation PDF à la sortie

**Module : Gérer mises en observation** `/prescripteur/observations`

*Initier une mise en observation :*
- Depuis une consultation ou directement depuis le dashboard
- Durée initiale en heures, motif, signes vitaux d'entrée

*Suivi en cours :*
- Timer visible sur chaque patient en observation
- Mise à jour des signes vitaux toutes les N heures
- Actions : Clôturer (retour à domicile) / Hospitaliser (conversion) / Prolonger

**Module : Gérer demandes de référence** `/prescripteur/references`

*Initier une référence :*
- Sélectionner la consultation source
- Choisir la structure de destination selon la pyramide (règle métier automatique)
- Niveau d'urgence : urgent / semi-urgent / non-urgent
- Description clinique détaillée (minimum 100 caractères)
- Joindre des documents médicaux (résultats d'examens, radio…)
- Aperçu de la fiche de référence avant envoi

*Suivi des références émises :*
- Tableau des références avec statut en temps réel
- Notification push à l'acceptation ou au refus

**Module : Contre-référence** `/prescripteur/contre-references`

*Créer une contre-référence :*
- Sélectionner la référence initiale correspondante
- Résumé du séjour : durée, actes réalisés, évolution clinique
- Diagnostic final
- Traitement prescrit à la sortie (ordonnance de sortie)
- Recommandations de suivi pour la structure d'origine
- Rendez-vous de contrôle proposé

**Module : Générer fiche contre-référence** (PDF officiel)
Contenu de la fiche PDF :
```
HEADER  : Logo Ministère de la Santé + bande tricolore Burkina
          "FICHE DE CONTRE-RÉFÉRENCE" + N° + Date
SECTION 1 : Identité du patient (nom, prénom, sexe, âge, N° dossier)
SECTION 2 : Structure émettrice de la référence + date de réception
SECTION 3 : Structure qui contre-réfère + service + prescripteur
SECTION 4 : Résumé clinique du séjour
SECTION 5 : Diagnostic retenu (codes CIM-10)
SECTION 6 : Actes réalisés pendant le séjour
SECTION 7 : Traitement prescrit à la sortie
SECTION 8 : Recommandations et date de contrôle suggérée
SECTION 9 : Signature et cachet du médecin + date
FOOTER  : Pied de page officiel Ministère de la Santé BF
```

**Fonctionnalité ajoutée — Antécédents** `/prescripteur/antecedents/{idDossier}`
- CRUD des antécédents médicaux, chirurgicaux, familiaux, allergiques
- Chaque antécédent avec type, description, date de déclaration
- Allergies mis en avant en rouge dans tout le dossier

**Fonctionnalité ajoutée — Ordonnances** `/prescripteur/ordonnances`
- Créer une ordonnance depuis une consultation
- Médicaments avec posologie, fréquence, durée, voie d'administration
- Valeur de l'ordonnance en FCFA (optionnel)
- Impression PDF avec entête officielle + QR code de vérification
- Historique des ordonnances par patient

---

### ESPACE ADMINISTRATEUR `/admin`

**Tableau de bord** — Cards statistiques :
| Card | Valeur | Couleur |
|------|--------|---------|
| Total utilisateurs actifs | nombre | Bleu |
| Gérants | nombre | Vert |
| Prescripteurs | nombre | Vert |
| Patients enregistrés | nombre | Orange |
| Services actifs | nombre | Bleu |
| Structures sanitaires | nombre | Vert |

**Module : Gérer utilisateurs** `/admin/utilisateurs`
- Tableau complet avec recherche, filtre par rôle/statut/structure
- Créer un utilisateur : formulaire avec sélection du rôle → champs dynamiques selon le rôle
- Modifier : informations personnelles, service, spécialité
- Activer / Suspendre / Désactiver un compte
- Réinitialiser le mot de passe (génère un mot de passe temporaire envoyé par email/SMS)
- Voir le détail : dernière connexion, IP, activité récente

**Module : Gérer services** `/admin/services`
- CRUD des services médicaux (Médecine générale, Chirurgie, Pédiatrie, Gynécologie, Urgences…)
- Affectation à une structure sanitaire
- Désigner un chef de service (prescripteur)
- Activer/désactiver un service
- Nombre de lits disponibles par service

**Module : Gérer structures sanitaires** `/admin/structures` — Fonctionnalité ajoutée
- CRUD des structures (CSPS, CMA, CHR, CHU)
- Informations complètes : nom, type, province, région, adresse, GPS
- Carte de géolocalisation des structures (Leaflet.js)
- Activation/désactivation d'une structure

**Module : Journal d'audit** `/admin/audit` — Fonctionnalité ajoutée
- Tableau des actions : qui / quoi / quand / depuis quelle IP
- Filtres : par utilisateur, par action (CREATE/UPDATE/DELETE/LOGIN), par date, par table
- Export CSV de l'audit pour une période donnée
- Alertes : tentatives de connexion échouées > 5 fois sur un compte

**Module : Rapports et statistiques** `/admin/rapports` — Fonctionnalité ajoutée
- Rapport mensuel : admissions, sorties, références, taux d'occupation
- Rapport par structure : comparatif des indicateurs entre structures
- Graphiques interactifs : courbes, histogrammes, camemberts
- Export PDF ou Excel des rapports

**Module : Paramètres système** `/admin/parametres` — Fonctionnalité ajoutée
- Délai maximum de traitement des références (alerte si dépassé)
- Durée maximale de mise en observation avant hospitalisation obligatoire
- Configuration des notifications (email activé, SMS activé)
- Gestion des codes CIM-10 disponibles dans le système

---

## 📋 ROUTES API COMPLÈTES `/api/v1/`

### Authentification
```
POST   /auth/login          → Connexion + token JWT
POST   /auth/logout         → Déconnexion + blacklist token
POST   /auth/refresh        → Rafraîchissement du token
GET    /auth/me             → Profil de l'utilisateur connecté
POST   /auth/forgot-password → Demande de réinitialisation
POST   /auth/reset-password → Réinitialisation avec token
```

### Patient (rôle : patient)
```
GET    /patient/dossier                 → Mon dossier complet
GET    /patient/consultations           → Mes consultations (paginées)
GET    /patient/hospitalisations        → Mes hospitalisations
GET    /patient/observations            → Mes mises en observation
GET    /patient/references              → Mes références
GET    /patient/documents               → Mes documents médicaux
GET    /patient/documents/{id}/download → Télécharger un document
PUT    /patient/profil                  → Modifier mes coordonnées
```

### Gérant (rôle : gerant, prescripteur)
```
GET    /gerant/dashboard                → Stats du tableau de bord
POST   /gerant/dossiers                 → Créer un dossier patient
GET    /gerant/dossiers                 → Lister les dossiers
GET    /gerant/dossiers/{id}            → Détail d'un dossier
PUT    /gerant/dossiers/{id}            → Modifier les infos patient
GET    /gerant/dossiers/search          → Recherche de dossier
POST   /gerant/admissions               → Créer une admission
GET    /gerant/admissions               → Lister les admissions
PUT    /gerant/admissions/{id}          → Modifier une admission
POST   /gerant/admissions/{id}/sortie   → Enregistrer une sortie
GET    /gerant/patients-affectes        → Liste patients affectés
POST   /gerant/affectations             → Affecter un patient
GET    /gerant/references/recues        → Références reçues en attente
POST   /gerant/references/{id}/accepter → Accepter une référence
POST   /gerant/references/{id}/refuser  → Refuser une référence
GET    /gerant/statistiques             → Stats du service
```

### Prescripteur (rôle : prescripteur)
```
GET    /prescripteur/dashboard                          → Stats
POST   /prescripteur/consultations                      → Créer consultation
GET    /prescripteur/consultations                      → Liste consultations
GET    /prescripteur/consultations/{id}                 → Détail
PUT    /prescripteur/consultations/{id}                 → Modifier
POST   /prescripteur/hospitalisations                   → Hospitaliser
GET    /prescripteur/hospitalisations                   → Liste
PUT    /prescripteur/hospitalisations/{id}              → Modifier
POST   /prescripteur/hospitalisations/{id}/sortie       → Sortie hospit.
POST   /prescripteur/observations                       → Mise en obs.
GET    /prescripteur/observations                       → Liste
PUT    /prescripteur/observations/{id}                  → Modifier
POST   /prescripteur/observations/{id}/hospitaliser     → Convertir en hospit.
POST   /prescripteur/observations/{id}/cloturer         → Clôturer
POST   /prescripteur/references                         → Créer référence
GET    /prescripteur/references                         → Mes références
POST   /prescripteur/contre-references                  → Créer contre-ref.
GET    /prescripteur/contre-references/{id}/fiche       → Générer PDF
POST   /prescripteur/antecedents                        → Ajouter antécédent
GET    /prescripteur/antecedents/{idDossier}            → Liste antécédents
PUT    /prescripteur/antecedents/{id}                   → Modifier
POST   /prescripteur/ordonnances                        → Créer ordonnance
GET    /prescripteur/ordonnances/{id}/pdf               → Générer PDF
```

### Administrateur (rôle : administrateur)
```
GET    /admin/dashboard                 → Stats globales
GET    /admin/utilisateurs              → Lister (tous rôles)
POST   /admin/utilisateurs              → Créer
GET    /admin/utilisateurs/{id}         → Détail
PUT    /admin/utilisateurs/{id}         → Modifier
POST   /admin/utilisateurs/{id}/suspendre → Suspendre
POST   /admin/utilisateurs/{id}/reset-password → Reset mdp
GET    /admin/services                  → Lister
POST   /admin/services                  → Créer
PUT    /admin/services/{id}             → Modifier
DELETE /admin/services/{id}             → Désactiver (soft)
GET    /admin/structures                → Lister
POST   /admin/structures                → Créer
PUT    /admin/structures/{id}           → Modifier
GET    /admin/audit                     → Journal d'audit
GET    /admin/rapports/mensuel          → Rapport mensuel PDF
GET    /admin/rapports/structures       → Comparatif structures
GET    /admin/statistiques              → Stats globales JSON
```

---

## 📄 PDFS OFFICIELS À GÉNÉRER

Utilise `barryvdh/laravel-dompdf`. Chaque PDF doit avoir :
- En-tête : Logo Ministère de la Santé (fourni) + bande tricolore rouge-jaune-vert Burkina Faso
- Pied de page : nom de la structure, date, numéro de page, "Confidentiel — Usage médical"
- Style sobre et professionnel, police Arial 11pt

**PDF 1 : Fiche de contre-référence** (déjà détaillé ci-dessus)

**PDF 2 : Ordonnance médicale**
```
Entête structure | Date | N° ordonnance
Identité patient (nom, âge, sexe, poids)
Liste des médicaments avec posologie
Validité de l'ordonnance
Signature + cachet prescripteur
QR code de vérification (optionnel)
```

**PDF 3 : Compte-rendu de consultation**
```
Entête | Date | N° consultation
Identité patient
Motif, anamnèse, paramètres vitaux
Examen clinique
Diagnostic
Conduite à tenir
Signature prescripteur
```

**PDF 4 : Bulletin d'hospitalisation**
```
Entête | Date | N° admission
Identité patient
Service + chambre + lit
Diagnostic d'entrée | Mode d'admission
Médecin référent
Instructions d'admission
```

**PDF 5 : Rapport statistique mensuel** (pour administrateur)
```
Entête Ministère
Période de référence
Tableau de bord : admissions, sorties, références
Graphiques exportés en image
Indicateurs clés
Signataire (directeur de structure)
```

---

## 🔔 SYSTÈME DE NOTIFICATIONS EN TEMPS RÉEL

### Événements déclencheurs de notifications
| Événement | Destinataire | Message |
|-----------|-------------|---------|
| Référence reçue | Gérant de la structure destination | "Nouvelle référence {urgence} reçue de {structure}" |
| Référence acceptée | Prescripteur émetteur | "Référence #{N} acceptée par {structure}" |
| Référence refusée | Prescripteur émetteur | "Référence #{N} refusée — Motif : {motif}" |
| Patient admis | Prescripteur du service | "Patient {nom} affecté à votre service" |
| Fin d'observation imminente | Prescripteur | "Observation du patient {nom} se termine dans 30 min" |
| Référence non traitée >2h | Gérant destination | "Référence urgente #{N} sans réponse depuis 2h" |
| Compte créé | Nouvel utilisateur | "Votre compte GDP Santé a été créé. Identifiant : {email}" |

### Implémentation Laravel
```php
// Utilise Laravel Broadcasting + Pusher (ou Laravel WebSockets en self-hosted)
// Ou simpler : Notifications Laravel avec database driver + polling Angular
```

---

## 🧠 RÈGLES MÉTIER COMPLÈTES

### Règle 1 — Unicité du dossier patient
Un patient ne peut posséder qu'un seul dossier actif. Avant toute création, le système vérifie l'existence via nom+prénom+dateNaissance ou numéro de téléphone. Si trouvé → retour du dossier existant avec code HTTP 409.

### Règle 2 — Héritage Gérant → Prescripteur
Le Prescripteur hérite de toutes les fonctionnalités du Gérant. Dans la sidebar Angular, les menus Gérant sont inclus dans l'espace Prescripteur. Dans Laravel, `role:gerant,prescripteur` protège les routes communes.

### Règle 3 — Flux de référence strict
- Une référence ne peut être créée qu'à partir d'une consultation documentée
- Seul un Prescripteur peut initier une référence
- Le Gérant de la structure destination doit traiter la référence (accepter/refuser)
- Une contre-référence ne peut être créée que si la référence initiale est au statut `acceptee` ET que la prise en charge est terminée (hospitalisation ou observation clôturée)
- La fiche PDF n'est générée que si la contre-référence est au statut `traitee`

### Règle 4 — Pyramide sanitaire et sens du flux
```
CSPS  → peut référer vers CMA, CHR, CHU
CMA   → peut référer vers CHR, CHU
CHR   → peut référer vers CHU uniquement
CHU   → ne peut pas référer vers le haut (niveau maximum)
Contre-référence : toujours vers la structure d'origine (structureDepart)
```

### Règle 5 — Observation → Hospitalisation
Une mise en observation peut être convertie en hospitalisation si le prescripteur le décide. Dans ce cas, un acte de type `hospitalisation` est créé et l'observation est marquée `hospitalisee`. Les deux restent dans le dossier.

### Règle 6 — Numérotation automatique
```
Dossier patient  : DOS-{AAAA}-{NNNNN padded}   ex: DOS-2025-00001
Admission        : ADM-{AAAA}-{NNNNN}           ex: ADM-2025-00042
Référence        : REF-{AAAA}-{NNNNN}           ex: REF-2025-00123
Contre-référence : CRF-{AAAA}-{NNNNN}           ex: CRF-2025-00045
Consultation     : CSL-{AAAA}-{NNNNN}           ex: CSL-2025-00789
Ordonnance       : ORD-{AAAA}-{NNNNN}           ex: ORD-2025-00321
```
Génération via une table `sequences` avec verrou optimiste pour éviter les doublons en concurrence.

### Règle 7 — Délais de réponse aux références
- Référence urgente : réponse obligatoire dans les 2 heures
- Référence semi-urgente : réponse dans les 24 heures
- Référence non-urgente : réponse dans les 72 heures
- Passé ces délais : notification d'alerte automatique aux responsables

### Règle 8 — Audit des accès aux dossiers
Chaque consultation d'un dossier patient (GET) déclenche un enregistrement dans `audit_logs`. Un patient ou un administrateur peut voir qui a accédé à son dossier.

### Règle 9 — Soft delete systématique
Aucune donnée médicale n'est supprimée physiquement. Les entités supprimées ont un champ `deleted_at` non nul. Seul l'administrateur peut voir les enregistrements supprimés.

### Règle 10 — Confidentialité des données
Un prescripteur ne peut consulter que les dossiers des patients affectés à son service, sauf en cas d'urgence (flag `acces_urgence` à documenter dans l'audit).

---

## 🔒 VALIDATIONS FORMULAIRES

### Validation Laravel (FormRequest) — exemples clés

**CreateDossierRequest**
```php
'nom'           => 'required|string|min:2|max:100',
'prenom'        => 'required|string|min:2|max:100',
'dateNaissance' => 'required|date|before:today',
'sexe'          => 'required|in:M,F',
'telephone'     => 'nullable|string|regex:/^[0-9]{8}$/', // 8 chiffres BF
'lieuNaissance' => 'required|string|max:150',
```

**CreateReferenceRequest**
```php
'idConsultation'      => 'required|exists:consultations,idConsultation',
'niveauUrgence'       => 'required|in:urgent,semi_urgent,non_urgent',
'descriptionRef'      => 'required|string|min:100',
'structureDestination'=> 'required|exists:structure_sanitaires,idSanitaire',
// Règle custom : la structure destination doit être d'un niveau supérieur
```

**CreateConsultationRequest**
```php
'symptome'         => 'required|string|min:20',
'poids'            => 'nullable|numeric|between:1,300',
'taille'           => 'nullable|numeric|between:30,250',
'tensionArterielle'=> 'nullable|string|regex:/^\d{2,3}\/\d{2,3}$/', // ex: 120/80
'temperature'      => 'nullable|numeric|between:30,45',
'idDossier'        => 'required|exists:dossier_patients,idDossier',
```

### Validation Angular (ReactiveFormsModule)
- Validators natifs : `Validators.required`, `Validators.email`, `Validators.minLength`
- Validateurs custom : téléphone burkinabè (8 chiffres), code CIM-10, date dans le passé
- Affichage des erreurs : message sous chaque champ dès `touched && invalid`
- Désactivation du bouton submit si `form.invalid`

---

## 🚀 DÉPLOIEMENT ET CONFIGURATION

### Variables d'environnement Laravel `.env`
```env
APP_NAME="GDP Santé"
APP_ENV=production
APP_KEY={generated}
APP_URL=https://gdpsante.sante.bf

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=gdpsante_prod
DB_USERNAME=gdpsante_user
DB_PASSWORD={strong_password}

CACHE_DRIVER=redis
QUEUE_CONNECTION=redis
SESSION_DRIVER=redis
REDIS_HOST=127.0.0.1
REDIS_PORT=6379

JWT_SECRET={generated}
JWT_TTL=1440
JWT_REFRESH_TTL=20160

MAIL_MAILER=smtp
MAIL_HOST=smtp.sante.bf
MAIL_PORT=587
MAIL_USERNAME=noreply@gdpsante.sante.bf

PUSHER_APP_ID={id}
PUSHER_APP_KEY={key}
PUSHER_APP_SECRET={secret}

DOMPDF_CHROOT=/var/www/gdpsante/storage
```

### Configuration Angular `environment.prod.ts`
```typescript
export const environment = {
  production: true,
  apiUrl: 'https://gdpsante.sante.bf/api/v1',
  pusherKey: '{pusher_key}',
  pusherCluster: 'eu',
};
```

### Commandes de démarrage (développement)
```bash
# Backend
composer install && php artisan key:generate && php artisan jwt:secret
php artisan migrate:fresh --seed
php artisan horizon        # Queue worker
php artisan serve --port=8000

# Frontend
npm install && ng serve --port=4200
```

---

## 🌱 DONNÉES DE TEST (Seeders)

Le seeder doit créer :
- 1 StructureSanitaire de chaque type (CSPS, CMA, CHR, CHU)
- 5 Services par structure (Médecine générale, Chirurgie, Pédiatrie, Urgences, Maternité)
- 1 Administrateur système (`admin@gdpsante.sante.bf` / `Admin@2025!`)
- 3 Gérants répartis sur les structures
- 5 Prescripteurs avec spécialités variées
- 20 Patients avec dossiers complets
- Des consultations, hospitalisations, observations et références de démonstration
- Des antécédents pour chaque dossier

---

## ✅ CHECKLIST DE LIVRAISON

### Backend
- [ ] Toutes les migrations créées et exécutées sans erreur
- [ ] Tous les modèles avec relations Eloquent et casts corrects
- [ ] Tous les controllers avec méthodes CRUD complètes
- [ ] FormRequest pour chaque endpoint mutant (POST, PUT)
- [ ] API Resources pour la sérialisation propre
- [ ] Observers enregistrés pour l'audit automatique
- [ ] JWT configuré avec blacklist Redis
- [ ] Middleware de rôle appliqué sur toutes les routes protégées
- [ ] Génération PDF fonctionnelle pour les 5 types de documents
- [ ] Tests unitaires pour les services métier critiques (Référence, Dossier)
- [ ] Seeders complets et rejouables

### Frontend
- [ ] Auth guard + Role guard sur toutes les routes protégées
- [ ] JWT interceptor + Error interceptor + Loading interceptor
- [ ] Composant StatCard réutilisable
- [ ] Tableaux paginés avec recherche et filtres sur tous les modules
- [ ] Formulaires réactifs avec validation complète
- [ ] Gestion des erreurs API avec messages utilisateur lisibles
- [ ] Génération et téléchargement de PDF depuis l'interface
- [ ] Responsive : mobile, tablette, desktop
- [ ] Logo Ministère de la Santé + bande tricolore sur la navbar

### Sécurité
- [ ] Aucune route sensible accessible sans token valide
- [ ] Rôles vérifiés côté serveur (jamais seulement côté client)
- [ ] Données d'audit enregistrées pour toutes les mutations
- [ ] Soft delete sur toutes les entités médicales
- [ ] CORS configuré pour n'accepter que le domaine frontend
- [ ] Validation de toutes les entrées utilisateur côté serveur
- [ ] Mots de passe hashés avec bcrypt (cost factor ≥ 12)

---

*Ce prompt couvre l'intégralité des fonctionnalités issues des diagrammes de cas d'utilisation et de classes fournis, enrichi de toutes les fonctionnalités complémentaires nécessaires à un système d'information hospitalier professionnel et complet pour le Burkina Faso.*
