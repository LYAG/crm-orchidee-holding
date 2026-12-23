import type { UserRole } from '@/lib/constants';

export type { UserRole };

export * from './professionnels';
export * from './validations';
export * from './missions';

// ─── Zone ────────────────────────────────────────────────────────────────────

export interface Zone {
  id: string;
  nom: string;
  region: string;
}

// ─── Utilisateur / Auth ───────────────────────────────────────────────────────

export interface Utilisateur {
  id: string;
  email: string;
  nom: string;
  prenom: string;
  role: UserRole;
  /** DELEGUE : zones couvertes. MANAGER : zones supervisées (l'équipe = les délégués de ces zones). */
  zoneIds?: string[];
  /** DELEGUE uniquement */
  managerId?: string;
  /** false = compte désactivé (connexion refusée) ; absent = actif. */
  actif?: boolean;
}

// ─── Support commercial ───────────────────────────────────────────────────────

export enum SupportType {
  PPT = 'PPT',
  PDF = 'PDF',
}

export interface SupportCommercial {
  id: string;
  titre: string;
  type: SupportType;
  nombreSlides: number;
  dateVersion: string;
  apercu?: string;
  actif: boolean;
  /** Incrémenté à chaque upload de fichier (POST /supports/{id}/fichier) — compare pour détecter une mise à jour. */
  version: number;
  /** Absent tant qu'aucun fichier n'a été mis en ligne. */
  tailleFichier?: number;
}

export interface SlideMetrique {
  slideIndex: number;
  titreSlide: string;
  tempsPasse: number; // secondes
}

export interface MetriquePresentation {
  id: string;
  supportId: string;
  rdvId?: string;
  datePresentation: string;
  dureeTotal: number; // secondes
  slides: SlideMetrique[];
  conforme: boolean;
  dureeMinimaleAttendue: number; // secondes
}

/** Une ligne du journal des présentations (voir SupportService.listerMetriques). */
export interface MetriquePresentationLigne {
  id: string;
  rdvId: string;
  delegueId: string;
  nomDelegue: string;
  supportId: string;
  titreSupport: string;
  professionnelId: string;
  nomProfessionnel: string;
  datePresentation: string;
  dureeTotal: number; // secondes
  dureeMinimaleAttendue: number; // secondes
  conforme: boolean;
  slides: SlideMetrique[];
}

/** Synthèse de conformité pour un délégué — inclut ceux sans aucune présentation sur la période (nbPresentations = 0). */
export interface SyntheseDeleguePresentation {
  delegueId: string;
  nomDelegue: string;
  nbPresentations: number;
  nbConformes: number;
  nbNonConformes: number;
  tauxConformite: number; // 0..1
  dureeMoyenneSecondes: number;
  dureeTotaleSecondes: number;
}

/** Synthèse de conformité pour un support — trié côté service par taux croissant (les plus fragiles d'abord). */
export interface SyntheseSupportPresentation {
  supportId: string;
  titreSupport: string;
  nbPresentations: number;
  tauxConformite: number; // 0..1
  dureeMoyenneSecondes: number;
}

/** Temps moyen passé sur un slide donné d'un support, toutes présentations confondues. */
export interface SlideMoyenne {
  slideIndex: number;
  titreSlide: string;
  dureeMoyenneSecondes: number;
  nbEchantillons: number;
}

/** Taux de conformité par semaine ISO (ex. "2026-W36"). */
export interface TendanceConformitePresentation {
  semaine: string;
  nbPresentations: number;
  tauxConformite: number; // 0..1
}

// ─── Paramètres globaux ───────────────────────────────────────────────────────

export interface ParametresApp {
  tempsMoyenParSlide: number; // secondes
}

// ─── Rôles & permissions ──────────────────────────────────────────────────────

export interface RoleDefinition {
  key: UserRole;
  label: string;
  color: string;
  bg: string;
  gradientFrom: string;
  gradientTo: string;
  description: string;
}

export type PermissionAccess = 'full' | 'partial' | 'none';

export interface PermissionModule {
  id: string;
  module: string;
  icon: string;
  /** Null pour un module de page purement déclaratif — non nul pour une règle métier réellement appliquée (voir PermissionChecker côté backend). */
  code: string | null;
  access: Record<UserRole, PermissionAccess>;
  labels: Partial<Record<UserRole, string>>;
}

// ─── Rendez-vous ─────────────────────────────────────────────────────────────

export enum RdvStatut {
  PLANIFIE = 'PLANIFIE',
  EN_COURS = 'EN_COURS',
  REALISE = 'REALISE',
  ANNULE = 'ANNULE',
}

export interface RendezVous {
  id: string;
  professionnelId: string;
  delegueId: string;
  /** Délégué qui a tenu ce RDV passé, si le portefeuille a été transféré depuis. */
  delegueOrigineId?: string | null;
  /** Supports commerciaux à présenter, dans l'ordre (au moins un). */
  supportIds: string[];
  dateHeure: string;
  dureeMinutes: number;
  statut: RdvStatut;
  motifAnnulation?: string;
  qualifie: boolean;
  metriqueId?: string;
  notes?: string;
  dateCreation: string;
}

// ─── Qualification RDV ────────────────────────────────────────────────────────

export enum QualificationProductif {
  PRODUCTIF = 'PRODUCTIF',
  NON_PRODUCTIF = 'NON_PRODUCTIF',
}

export enum MotifNonProductif {
  CLIENT_ABSENT = 'CLIENT_ABSENT',
  REPORTE = 'REPORTE',
  PAS_INTERESSE = 'PAS_INTERESSE',
  AUTRE = 'AUTRE',
}

export enum QualificationOpportunite {
  OPPORTUNITE_IDENTIFIEE = 'OPPORTUNITE_IDENTIFIEE',
  DEVIS_DEMANDE = 'DEVIS_DEMANDE',
  AUCUNE = 'AUCUNE',
}

export enum QualificationTransformation {
  TRANSFORME_CLIENT = 'TRANSFORME_CLIENT',
  RELANCE_NECESSAIRE = 'RELANCE_NECESSAIRE',
}

export enum CanalRelance {
  TELEPHONE = 'TELEPHONE',
  EMAIL = 'EMAIL',
  VISITE = 'VISITE',
}

export interface QualificationRDV {
  id: string;
  rdvId: string;
  productif: QualificationProductif;
  motifNonProductif?: MotifNonProductif;
  motifNonProductifAutre?: string;
  opportunite: QualificationOpportunite;
  montantEstimeDevis?: number;
  descriptionDevis?: string;
  transformation: QualificationTransformation;
  dateRelance?: string;
  canalRelance?: CanalRelance;
  dateQualification: string;
  qualifiePar: string;
  modifiePar?: string;
  dateModification?: string;
  logModification?: string;
  // Suivi mensuel (fiche papier "Planning Mensuel — Fiche de Suivi") — voir mobile-crm-oh,
  // renseigné uniquement depuis l'app mobile délégué (pas de saisie web pour l'instant).
  numeroVisiteMois?: number;
  produitConnuEtPrescrit?: boolean;
  nombreDeCas?: number;
  engagementChiffre?: number;
  engagementRespecte?: boolean;
  retourEngagement?: string;
  tousCasBeneficient?: boolean;
  remerciement?: string;
  pourquoiNonRespecte?: string;
}

export interface VisiteMensuelle {
  numeroVisite: number;
  dateVisite: string;
  produitConnuEtPrescrit?: boolean;
  nombreDeCas?: number;
  engagementChiffre?: number;
  engagementRespecte?: boolean;
  retourEngagement?: string;
  tousCasBeneficient?: boolean;
  remerciement?: string;
  pourquoiNonRespecte?: string;
}

export interface FicheMensuelleProfessionnel {
  professionnelId: string;
  professionnelNom: string;
  centreId: string | null;
  centreNom: string;
  visites: VisiteMensuelle[];
}

// ─── Opportunité & Devis ──────────────────────────────────────────────────────

export enum OpportuniteEtape {
  IDENTIFIEE = 'IDENTIFIEE',
  DEVIS_ENVOYE = 'DEVIS_ENVOYE',
  NEGOCIATION = 'NEGOCIATION',
  GAGNEE = 'GAGNEE',
  PERDUE = 'PERDUE',
}

export enum DevisStatut {
  EN_ATTENTE = 'EN_ATTENTE',
  ACCEPTE = 'ACCEPTE',
  REFUSE = 'REFUSE',
}

export interface Devis {
  id: string;
  opportuniteId: string;
  montant: number;
  dateEnvoi: string;
  statut: DevisStatut;
  description?: string;
}

export interface NoteOpportunite {
  id: string;
  contenu: string;
  auteurId: string;
  date: string;
}

export interface Opportunite {
  id: string;
  professionnelId: string;
  delegueId: string;
  titre: string;
  montantEstime: number;
  probabilite: number; // 0–100
  etape: OpportuniteEtape;
  rdvIds: string[];
  devis: Devis[];
  notes: NoteOpportunite[];
  dateDerniereMaj: string;
  dateCreation: string;
  motifPerte?: string;
}

// ─── Reporting ────────────────────────────────────────────────────────────────

export interface KpiDelegue {
  delegueId: string;
  rdvSemaine: number;
  tauxTransformation: number; // 0–1
  montantPipelineEnCours: number;
  relancesAVenir: number;
  activiteParSemaine: { semaine: string; nbRdv: number }[];
}

export interface KpiManager {
  managerId: string;
  delegues: {
    delegueId: string;
    nom: string;
    nbRdv: number;
    tauxTransformation: number;
    montantPipeline: number;
  }[];
  pipelineGlobal: number;
  tauxTransformationGlobal: number;
}

export interface TopDelegue {
  delegueId: string;
  nom: string;
  tauxTransformation: number;
  nbRdv: number;
}

export interface KpiAdmin {
  doublonsEnAttente: number;
  professionnelsNonAttribuesSup30j: number;
  pipelineTotal: number;
  tauxTransformationGlobal: number;
  rdvRealises: number;
  /** RDV réalisés + RDV encore à réaliser (planifiés/en cours) — hors annulés. */
  rdvTotal: number;
  conversionsT3VersT2: number;
  conversionsT2VersT3: number;
  /** Conversions T1 → ST (toutes périodes) — seules affichées pour l'instant sur le tableau de bord. */
  conversionsT1VersSt: number;
  topDelegues: TopDelegue[];
}

// ─── Objectifs de conversion T1 → ST ──────────────────────────────────────────

export interface ObjectifMois {
  mois: number; // 1-12
  /** null = pas d'override ce mois-ci : il hérite de valeurParDefaut. */
  valeurSpecifique: number | null;
  /** Valeur réellement appliquée (valeurSpecifique, sinon valeurParDefaut, sinon 0). */
  valeurEffective: number;
}

export interface ObjectifAnnee {
  annee: number;
  /** null si aucun objectif par défaut n'a encore été fixé pour cette année. */
  valeurParDefaut: number | null;
  mois: ObjectifMois[];
}

export interface ProgressionConversion {
  delegueId: string;
  nomDelegue: string;
  nbConversions: number;
  objectif: number;
}

// ─── Objectifs de RDV (par délégué, fixés par son manager) ────────────────────

export interface ObjectifRdvAnnee {
  delegueId: string;
  annee: number;
  /** null si aucun objectif par défaut n'a encore été fixé pour cette année. */
  valeurParDefaut: number | null;
  mois: ObjectifMois[];
}

export interface ProgressionRdv {
  delegueId: string;
  nomDelegue: string;
  nbRdvRealises: number;
  objectif: number;
}

// ─── Notation mensuelle des délégués ──────────────────────────────────────────

/** MANUEL : note /20 saisie par le manager. OBJECTIF_* : taux d'atteinte de l'objectif du mois × 20 (calculé). */
export type TypeCritereNotation = 'MANUEL' | 'OBJECTIF_RDV' | 'OBJECTIF_CONVERSION';

export interface CritereNotation {
  id: string;
  libelle: string;
  description: string | null;
  type: TypeCritereNotation;
  /** Pondération dans la moyenne du mois (1 à 10). */
  poids: number;
  actif: boolean;
  ordre: number;
}

export interface NoteCritere {
  critereId: string;
  libelle: string;
  type: TypeCritereNotation;
  poids: number;
  /** null : critère manuel pas encore noté, ou critère automatique sans objectif (ignoré). */
  note: number | null;
  /** Explication du calcul pour les critères automatiques (ex. « 8 / 10 RDV réalisés »). */
  detail: string | null;
}

export interface NotationMois {
  delegueId: string;
  nomDelegue: string;
  annee: number;
  mois: number;
  /** Moyenne pondérée /20 des critères notés (null si aucun). */
  noteFinale: number | null;
  /** Une évaluation a été enregistrée par le manager. */
  saisie: boolean;
  /** Tous les critères manuels actifs sont notés. */
  complete: boolean;
  criteres: NoteCritere[];
  commentaire: string | null;
  auteurNom: string | null;
  dateModification: string | null;
}

// ─── Filtres génériques ───────────────────────────────────────────────────────

export interface FiltresRdv {
  delegueId?: string;
  professionnelId?: string;
  statut?: RdvStatut;
  dateDebut?: string;
  dateFin?: string;
}

export interface FiltresOpportunite {
  etape?: OpportuniteEtape;
  delegueId?: string;
  zoneId?: string;
}

export interface PeriodeRapport {
  debut: string;
  fin: string;
}
