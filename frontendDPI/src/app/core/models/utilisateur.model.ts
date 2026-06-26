export interface Utilisateur {
  idUser: number;
  nom: string;
  prenom: string;
  sexe: 'M' | 'F';
  telephone: string;
  email: string;
  role: 'patient' | 'gerant' | 'prescripteur' | 'administrateur';
  statut: 'actif' | 'inactif' | 'suspendu';
  derniereConnexion?: string;
  createdAt?: string;
}

export interface Patient {
  idPatient: number;
  idUser: number;
  lieuNaissance: string;
  dateNaissance: string;
  groupeSanguin?: string;
  nomMere?: string;
  prenomMere?: string;
  nomPere?: string;
  prenomPere?: string;
  nomPersonnePrevenir?: string;
  prenomPersonnePrevenir?: string;
  contactPrevenir?: string;
  relationPrevenir?: string;
  user?: Utilisateur;
  dossierPatient?: DossierPatient;
  createdAt?: string;
  updatedAt?: string;
}

export interface DossierPatient {
  idDossier: number;
  idPatient: number;
  numeroDossier: string;
  dateCreation: string;
  statut: 'actif' | 'archive';
  patient?: Patient;
  antecedents?: Antecedent[];
  consultations?: Consultation[];
  actesMedicaux?: ActeMedical[];
  references?: Reference[];
  createdAt?: string;
  updatedAt?: string;
}

export interface Consultation {
  idConsultation: number;
  idPrescripteur: number;
  idDossier: number;
  symptome: string;
  anamnese?: string;
  examenClinique?: string;
  diagnostic?: string;
  typeConsultation?: string;
  poids?: number;
  taille?: number;
  imc?: number;
  tensionArterielle?: string;
  temperature?: number;
  frequenceCardiaque?: number;
  saturationO2?: number;
  dateConsultation: string;
  ordonnance?: string;
  prescripteur?: Prescripteur;
  dossierPatient?: DossierPatient;
  references?: Reference[];
  createdAt?: string;
  updatedAt?: string;
}

export interface ActeMedical {
  idActe: number;
  idDossier: number;
  idPrescripteur: number;
  type_acte: string;
  motif: string;
  dateDebut: string;
  dateFin?: string;
  statut: string;
  hospitalisation?: Hospitalisation;
  miseEnObservation?: MiseEnObservation;
  prescripteur?: Prescripteur;
  createdAt?: string;
}

export interface Hospitalisation {
  idHospitalisation: number;
  idActe: number;
  statutHospi: 'en_cours' | 'terminee' | 'transferee' | 'decede';
  chambre?: string;
  lit?: string;
  dateEntreePrevue?: string;
  dateSortiePrevue?: string;
  dateSortieReelle?: string;
  modeEntree?: string;
  modeSortie?: string;
  acteMedical?: ActeMedical;
  createdAt?: string;
  updatedAt?: string;
}

export interface MiseEnObservation {
  idObservation: number;
  idActe: number;
  statutObservation: 'en_cours' | 'terminee' | 'hospitalisee';
  dureeObservation?: number;
  signesVitaux?: Record<string, unknown>;
  evolution?: string;
  acteMedical?: ActeMedical;
  createdAt?: string;
  updatedAt?: string;
}

export interface Reference {
  idReference: number;
  idConsultation: number;
  idDossier: number;
  idPrescripteur: number;
  idGerantDecision?: number;
  numeroReference?: string;
  type: 'reference' | 'contre_reference';
  niveauUrgence: 'urgent' | 'semi_urgent' | 'non_urgent';
  descriptionRef: string;
  structureDepart: string;
  structureDestination?: string;
  statut: 'en_attente' | 'acceptee' | 'refusee' | 'traitee' | 'annulee';
  motifRefus?: string;
  dateDecision?: string;
  consultation?: Consultation;
  dossierPatient?: DossierPatient;
  prescripteur?: Prescripteur;
  createdAt?: string;
  updatedAt?: string;
}

export interface Antecedent {
  idAntecedent: number;
  idDossier: number;
  idPrescripteur?: number;
  typeAntecedent: 'medical' | 'chirurgical' | 'familial' | 'allergique' | 'gyneco_obstetrical';
  description: string;
  dateDeclaration: string;
  createdAt?: string;
}

export interface Gerant {
  idGerant: number;
  matricule?: string;
  user?: Utilisateur;
  service?: Service;
  prescripteur?: Prescripteur;
  createdAt?: string;
}

export interface Prescripteur {
  idPrescripteur: number;
  specialite: string;
  numeroOrdre?: string;
  user?: Utilisateur;
  gerant?: Gerant;
  createdAt?: string;
}

export interface Service {
  idService: number;
  idSanitaire: number;
  nomService: string;
  description?: string;
  statut: string;
  nombreLits?: number;
  structureSanitaire?: StructureSanitaire;
  gerants?: Gerant[];
  createdAt?: string;
}

export interface StructureSanitaire {
  idSanitaire: number;
  nomSanitaire: string;
  typeStructure: 'CSPS' | 'CMA' | 'CHR' | 'CHU';
  province?: string;
  region?: string;
  adresse?: string;
  telephone?: string;
  email?: string;
  statut: string;
  services?: Service[];
  createdAt?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
  links: {
    first: string;
    last: string;
    prev: string | null;
    next: string | null;
  };
}

export interface ApiResponse<T> {
  data: T;
  message?: string;
}

export interface ApiError {
  message: string;
  errors?: Record<string, string[]>;
}
