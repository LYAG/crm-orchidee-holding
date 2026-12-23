import { UserRole } from '@/lib/constants';
import {
  DevisStatut,
  MetriquePresentation,
  Opportunite,
  OpportuniteEtape,
  ParametresApp,
  QualificationOpportunite,
  QualificationProductif,
  QualificationRDV,
  QualificationTransformation,
  RdvStatut,
  RendezVous,
  SupportType,
} from '@/types';
import type {
  PermissionModule,
  RoleDefinition,
  SupportCommercial,
  Utilisateur,
  Zone,
} from '@/types';

// ─── Zones ────────────────────────────────────────────────────────────────────

export const zones: Zone[] = [
  { id: 'zone-1', nom: 'Abidjan', region: 'District Autonome d\'Abidjan' },
  { id: 'zone-2', nom: 'Bouaké', region: 'Vallée du Bandama' },
  { id: 'zone-3', nom: 'San-Pédro', region: 'Bas-Sassandra' },
];

// ─── Utilisateurs ─────────────────────────────────────────────────────────────

export const utilisateurs: Utilisateur[] = [
  {
    id: 'admin-1',
    email: 'admin@orchidee-holding.ci',
    nom: 'Orchidée',
    prenom: 'Admin',
    role: UserRole.ADMIN,
  },
  {
    id: 'manager-1',
    email: 'f.kone@orchidee-holding.ci',
    nom: 'Koné',
    prenom: 'Fatoumata',
    role: UserRole.MANAGER,
    zoneIds: ['zone-1', 'zone-2'],
  },
  {
    id: 'manager-2',
    email: 's.coulibaly@orchidee-holding.ci',
    nom: 'Coulibaly',
    prenom: 'Seydou',
    role: UserRole.MANAGER,
    zoneIds: ['zone-3'],
  },
  {
    id: 'delegue-1',
    email: 'k.nguessan@orchidee-holding.ci',
    nom: 'N\'Guessan',
    prenom: 'Kouassi',
    role: UserRole.DELEGUE,
    zoneIds: ['zone-1'],
    managerId: 'manager-1',
  },
  {
    id: 'delegue-2',
    email: 'a.traore@orchidee-holding.ci',
    nom: 'Traoré',
    prenom: 'Adjoua',
    role: UserRole.DELEGUE,
    zoneIds: ['zone-1'],
    managerId: 'manager-1',
  },
  {
    id: 'delegue-3',
    email: 'a.diallo@orchidee-holding.ci',
    nom: 'Diallo',
    prenom: 'Adama',
    role: UserRole.DELEGUE,
    zoneIds: ['zone-2'],
    managerId: 'manager-1',
  },
  {
    id: 'delegue-4',
    email: 'am.bamba@orchidee-holding.ci',
    nom: 'Bamba',
    prenom: 'Aminata',
    role: UserRole.DELEGUE,
    zoneIds: ['zone-3'],
    managerId: 'manager-2',
  },
  {
    id: 'delegue-5',
    email: 'm.ouattara@orchidee-holding.ci',
    nom: 'Ouattara',
    prenom: 'Moussa',
    role: UserRole.DELEGUE,
    zoneIds: ['zone-3'],
    managerId: 'manager-2',
  },
];

// Mots de passe mockés pour les tests (en clair uniquement côté mock)
export const mockCredentials: Record<string, string> = {
  'admin@orchidee-holding.ci': 'admin2026',
  'f.kone@orchidee-holding.ci': 'manager2026',
  's.coulibaly@orchidee-holding.ci': 'manager2026',
  'k.nguessan@orchidee-holding.ci': 'delegue2026',
  'a.traore@orchidee-holding.ci': 'delegue2026',
  'a.diallo@orchidee-holding.ci': 'delegue2026',
  'am.bamba@orchidee-holding.ci': 'delegue2026',
  'm.ouattara@orchidee-holding.ci': 'delegue2026',
};

// ─── Supports commerciaux ─────────────────────────────────────────────────────

export const supports: SupportCommercial[] = [
  {
    id: 'support-1',
    titre: 'Présentation Orchidée Holding — Groupe B2B Ivoirien',
    type: SupportType.PPT,
    nombreSlides: 12,
    dateVersion: '2026-01-15',
    apercu: '/placeholders/support-1.png',
    actif: true,
    version: 1,
  },
  {
    id: 'support-2',
    titre: 'Catalogue Solutions B2B 2026 — Côte d\'Ivoire',
    type: SupportType.PDF,
    nombreSlides: 8,
    dateVersion: '2026-03-01',
    apercu: '/placeholders/support-2.png',
    actif: true,
    version: 1,
  },
  {
    id: 'support-3',
    titre: 'Avantages Concurrentiels & Partenariat CI',
    type: SupportType.PPT,
    nombreSlides: 10,
    dateVersion: '2026-04-20',
    apercu: '/placeholders/support-3.png',
    actif: true,
    version: 1,
  },
];

// ─── Paramètres globaux ───────────────────────────────────────────────────────

export const parametresApp: ParametresApp = {
  tempsMoyenParSlide: 120, // 2 minutes par slide
};

// ─── Rôles & permissions ──────────────────────────────────────────────────────

export const roleDefinitions: RoleDefinition[] = [
  {
    key: UserRole.DELEGUE,
    label: 'Délégué',
    color: '#2E6B5B',
    bg: '#E8F2EE',
    gradientFrom: '#2E5C2E',
    gradientTo: '#2E6B5B',
    description: 'Agent commercial terrain. Gère ses propres prospects et rendez-vous dans sa zone.',
  },
  {
    key: UserRole.MANAGER,
    label: 'Manager',
    color: '#1F5FA8',
    bg: '#EAF1FA',
    gradientFrom: '#0D47A1',
    gradientTo: '#1F5FA8',
    description: 'Responsable d\'équipe. Supervise les délégués, visualise le reporting et attribue les prospects.',
  },
  {
    key: UserRole.ADMIN,
    label: 'Administrateur',
    color: '#6B3FA0',
    bg: '#F1ECF8',
    gradientFrom: '#4A148C',
    gradientTo: '#6B3FA0',
    description: 'Accès complet. Administre les utilisateurs, zones, paramètres et toutes les données.',
  },
];

export const permissionModules: PermissionModule[] = [
  {
    id: 'perm-dashboard',
    module: 'Tableau de bord',
    icon: 'DashboardOutlined',
    code: null,
    access: { DELEGUE: 'partial', MANAGER: 'partial', ADMIN: 'full' },
    labels: {
      DELEGUE: 'Ses propres KPIs',
      MANAGER: 'KPIs de l\'équipe',
      ADMIN: 'Vue globale',
    },
  },
  {
    id: 'perm-prospects',
    module: 'Prospects',
    icon: 'TeamOutlined',
    code: null,
    access: { DELEGUE: 'partial', MANAGER: 'partial', ADMIN: 'full' },
    labels: {
      DELEGUE: 'Sa zone (PNA + attribués)',
      MANAGER: 'Équipe + attribution',
      ADMIN: 'Tous + CRUD complet',
    },
  },
  {
    id: 'perm-rdv',
    module: 'Rendez-vous',
    icon: 'CalendarOutlined',
    code: null,
    access: { DELEGUE: 'partial', MANAGER: 'partial', ADMIN: 'full' },
    labels: {
      DELEGUE: 'Ses propres RDV',
      MANAGER: 'RDV de l\'équipe',
      ADMIN: 'Tous les RDV',
    },
  },
  {
    id: 'perm-opportunites',
    module: 'Opportunités',
    icon: 'TrophyOutlined',
    code: null,
    access: { DELEGUE: 'partial', MANAGER: 'partial', ADMIN: 'full' },
    labels: {
      DELEGUE: 'Ses propres opportunités',
      MANAGER: 'Équipe + pipeline',
      ADMIN: 'Toutes + pipeline global',
    },
  },
  {
    id: 'perm-supports',
    module: 'Supports commerciaux',
    icon: 'FileTextOutlined',
    code: null,
    access: { DELEGUE: 'partial', MANAGER: 'partial', ADMIN: 'full' },
    labels: {
      DELEGUE: 'Consultation + présentation',
      MANAGER: 'Consultation + présentation',
      ADMIN: 'CRUD complet + import',
    },
  },
  {
    id: 'perm-reporting',
    module: 'Reporting équipe',
    icon: 'BarChartOutlined',
    code: null,
    access: { DELEGUE: 'none', MANAGER: 'full', ADMIN: 'full' },
    labels: {
      MANAGER: 'Son équipe',
      ADMIN: 'Toutes les équipes',
    },
  },
  {
    id: 'perm-utilisateurs',
    module: 'Utilisateurs & Zones',
    icon: 'UsergroupAddOutlined',
    code: null,
    access: { DELEGUE: 'none', MANAGER: 'none', ADMIN: 'full' },
    labels: { ADMIN: 'CRUD complet' },
  },
  {
    id: 'perm-parametres',
    module: 'Paramètres',
    icon: 'SettingOutlined',
    code: null,
    access: { DELEGUE: 'none', MANAGER: 'none', ADMIN: 'full' },
    labels: { ADMIN: 'Configuration globale' },
  },
  {
    id: 'perm-objectifs-conversion',
    module: 'Objectifs de conversion (qui peut les fixer)',
    icon: 'AimOutlined',
    code: 'OBJECTIFS_CONVERSION',
    access: { DELEGUE: 'none', MANAGER: 'none', ADMIN: 'full' },
    labels: { ADMIN: "Fixe l'objectif T1 → ST pour tous les délégués" },
  },
  {
    id: 'perm-objectifs-rdv',
    module: 'Objectifs de RDV (qui peut les fixer)',
    icon: 'CalendarOutlined',
    code: 'OBJECTIFS_RDV',
    access: { DELEGUE: 'none', MANAGER: 'full', ADMIN: 'none' },
    labels: { MANAGER: 'Fixe l\'objectif de chaque délégué de son équipe' },
  },
  {
    id: 'perm-drag-drop-classification',
    module: 'Glisser-déposer classification (T1 ↔ ST)',
    icon: 'MergeCellsOutlined',
    code: 'DRAG_DROP_CLASSIFICATION',
    access: { DELEGUE: 'full', MANAGER: 'none', ADMIN: 'none' },
    labels: { DELEGUE: 'Propose un changement de classification par glisser-déposer' },
  },
  {
    id: 'perm-modification-qualification',
    module: 'Modification d\'une qualification verrouillée',
    icon: 'SafetyCertificateOutlined',
    code: 'MODIFICATION_QUALIFICATION',
    access: { DELEGUE: 'none', MANAGER: 'full', ADMIN: 'full' },
    labels: {
      MANAGER: 'Rouvre une qualification déjà verrouillée',
      ADMIN: 'Rouvre une qualification déjà verrouillée',
    },
  },
  {
    id: 'perm-edition-fiche-professionnel',
    module: 'Édition directe de fiche professionnel',
    icon: 'EditOutlined',
    code: 'EDITION_FICHE_PROFESSIONNEL',
    access: { DELEGUE: 'none', MANAGER: 'full', ADMIN: 'full' },
    labels: {
      DELEGUE: 'Doit passer par une demande de validation',
      MANAGER: 'Modifie directement',
      ADMIN: 'Modifie directement',
    },
  },
  // Module Formation (voir V19__formation_permissions.sql côté backend).
  {
    id: 'perm-formation-conception',
    module: 'Formation — conception (formations, modules, quiz)',
    icon: 'ReadOutlined',
    code: 'FORMATION_CONCEPTION',
    access: { DELEGUE: 'none', MANAGER: 'partial', ADMIN: 'full' },
    labels: {
      MANAGER: 'Crée et gère ses formations et exercices, complète les brouillons',
      ADMIN: 'Gère toutes les formations, publication et archivage',
    },
  },
  {
    id: 'perm-formation-affectation',
    module: 'Formation — affectations',
    icon: 'UsergroupAddOutlined',
    code: 'FORMATION_AFFECTATION',
    access: { DELEGUE: 'none', MANAGER: 'partial', ADMIN: 'full' },
    labels: {
      MANAGER: 'Affecte aux délégués de son équipe, autorise de nouvelles tentatives',
      ADMIN: 'Affectation globale',
    },
  },
  {
    id: 'perm-formation-suivi',
    module: 'Formation — suivi, corrections et statistiques',
    icon: 'LineChartOutlined',
    code: 'FORMATION_SUIVI',
    access: { DELEGUE: 'none', MANAGER: 'partial', ADMIN: 'full' },
    labels: { MANAGER: 'Suivi et corrections de son équipe', ADMIN: 'Statistiques globales' },
  },
  {
    id: 'perm-formation-export',
    module: 'Formation — export des résultats',
    icon: 'DownloadOutlined',
    code: 'FORMATION_EXPORT',
    access: { DELEGUE: 'none', MANAGER: 'full', ADMIN: 'full' },
    labels: {},
  },
  {
    id: 'perm-formation-espace',
    module: 'Formation — espace apprenant',
    icon: 'BookOutlined',
    code: 'FORMATION_ESPACE',
    access: { DELEGUE: 'full', MANAGER: 'none', ADMIN: 'none' },
    labels: { DELEGUE: 'Suit ses formations, passe les évaluations, consulte ses résultats publiés' },
  },
  {
    id: 'perm-journal-audit',
    module: 'Journal d’audit (exports et connexions)',
    icon: 'AuditOutlined',
    code: 'JOURNAL_AUDIT',
    access: { DELEGUE: 'none', MANAGER: 'none', ADMIN: 'full' },
    labels: {
      MANAGER: 'Exports et connexions de son équipe',
      ADMIN: 'Tous les exports et toutes les connexions',
    },
  },
];

// ─── Rendez-vous ─────────────────────────────────────────────────────────────

export const rendezvous: RendezVous[] = [
  // Passés — Kouassi N'Guessan
  {
    id: 'rdv-1',
    professionnelId: 'pro-1',
    delegueId: 'delegue-1',
    supportIds: ['support-1', 'support-2'],
    dateHeure: '2026-06-10T10:00:00',
    dureeMinutes: 60,
    statut: RdvStatut.REALISE,
    qualifie: true,
    notes: 'Bon accueil du prospect, intéressé par nos offres de services.',
    dateCreation: '2026-06-05',
  },
  {
    id: 'rdv-2',
    professionnelId: 'pro-2',
    delegueId: 'delegue-1',
    supportIds: ['support-2'],
    dateHeure: '2026-06-12T14:00:00',
    dureeMinutes: 45,
    statut: RdvStatut.REALISE,
    qualifie: true,
    notes: 'Devis demandé suite à la présentation du catalogue.',
    dateCreation: '2026-06-08',
  },
  {
    id: 'rdv-3',
    professionnelId: 'pro-9',
    delegueId: 'delegue-2',
    supportIds: ['support-3'],
    dateHeure: '2026-06-05T09:30:00',
    dureeMinutes: 75,
    statut: RdvStatut.REALISE,
    qualifie: false,
    notes: 'RDV à qualifier — prospect réceptif mais en attente de validation budgétaire.',
    dateCreation: '2026-06-01',
  },
  {
    id: 'rdv-4',
    professionnelId: 'pro-16',
    delegueId: 'delegue-3',
    supportIds: ['support-1'],
    dateHeure: '2026-06-08T11:00:00',
    dureeMinutes: 60,
    statut: RdvStatut.REALISE,
    qualifie: true,
    dateCreation: '2026-06-03',
  },
  {
    id: 'rdv-5',
    professionnelId: 'pro-19',
    delegueId: 'delegue-4',
    supportIds: ['support-2'],
    dateHeure: '2026-06-15T16:00:00',
    dureeMinutes: 45,
    statut: RdvStatut.REALISE,
    qualifie: true,
    dateCreation: '2026-06-10',
  },
  // Annulé
  {
    id: 'rdv-6',
    professionnelId: 'pro-2',
    delegueId: 'delegue-1',
    supportIds: ['support-3'],
    dateHeure: '2026-06-18T10:00:00',
    dureeMinutes: 60,
    statut: RdvStatut.ANNULE,
    motifAnnulation: 'Prospect absent au dernier moment, report à planifier.',
    qualifie: false,
    dateCreation: '2026-06-14',
  },
  // À venir — Kouassi N'Guessan
  {
    id: 'rdv-7',
    professionnelId: 'pro-1',
    delegueId: 'delegue-1',
    supportIds: ['support-2'],
    dateHeure: '2026-07-03T10:00:00',
    dureeMinutes: 60,
    statut: RdvStatut.PLANIFIE,
    qualifie: false,
    dateCreation: '2026-06-25',
  },
  // À venir — Adjoua Traoré
  {
    id: 'rdv-8',
    professionnelId: 'pro-10',
    delegueId: 'delegue-2',
    supportIds: ['support-1'],
    dateHeure: '2026-07-04T14:30:00',
    dureeMinutes: 45,
    statut: RdvStatut.PLANIFIE,
    qualifie: false,
    dateCreation: '2026-06-26',
  },
  // À venir — Aminata Bamba
  {
    id: 'rdv-9',
    professionnelId: 'pro-20',
    delegueId: 'delegue-4',
    supportIds: ['support-3'],
    dateHeure: '2026-07-07T09:00:00',
    dureeMinutes: 75,
    statut: RdvStatut.PLANIFIE,
    qualifie: false,
    dateCreation: '2026-06-27',
  },
  // RDV du prospect-15 (CLIENT transformé) — Moussa Ouattara
  {
    id: 'rdv-10',
    professionnelId: 'pro-21',
    delegueId: 'delegue-5',
    supportIds: ['support-1'],
    dateHeure: '2026-06-20T11:00:00',
    dureeMinutes: 90,
    statut: RdvStatut.REALISE,
    qualifie: true,
    dateCreation: '2026-06-15',
  },
];

// ─── Qualifications ───────────────────────────────────────────────────────────

export const qualifications: QualificationRDV[] = [
  {
    id: 'qual-1',
    rdvId: 'rdv-1',
    productif: QualificationProductif.PRODUCTIF,
    opportunite: QualificationOpportunite.OPPORTUNITE_IDENTIFIEE,
    transformation: QualificationTransformation.RELANCE_NECESSAIRE,
    dateRelance: '2026-07-10',
    canalRelance: undefined,
    dateQualification: '2026-06-10',
    qualifiePar: 'delegue-1',
  },
  {
    id: 'qual-2',
    rdvId: 'rdv-2',
    productif: QualificationProductif.PRODUCTIF,
    opportunite: QualificationOpportunite.DEVIS_DEMANDE,
    montantEstimeDevis: 15000,
    descriptionDevis: 'Contrat annuel gestion de flotte logistique',
    transformation: QualificationTransformation.RELANCE_NECESSAIRE,
    dateRelance: '2026-07-15',
    dateQualification: '2026-06-12',
    qualifiePar: 'delegue-1',
  },
  {
    id: 'qual-4',
    rdvId: 'rdv-4',
    productif: QualificationProductif.PRODUCTIF,
    opportunite: QualificationOpportunite.OPPORTUNITE_IDENTIFIEE,
    transformation: QualificationTransformation.RELANCE_NECESSAIRE,
    dateRelance: '2026-07-08',
    dateQualification: '2026-06-08',
    qualifiePar: 'delegue-3',
  },
  {
    id: 'qual-5',
    rdvId: 'rdv-5',
    productif: QualificationProductif.PRODUCTIF,
    opportunite: QualificationOpportunite.DEVIS_DEMANDE,
    montantEstimeDevis: 8500,
    descriptionDevis: 'Prestation conseil logistique portuaire 6 mois',
    transformation: QualificationTransformation.RELANCE_NECESSAIRE,
    dateRelance: '2026-07-20',
    dateQualification: '2026-06-15',
    qualifiePar: 'delegue-4',
  },
  {
    id: 'qual-10',
    rdvId: 'rdv-10',
    productif: QualificationProductif.PRODUCTIF,
    opportunite: QualificationOpportunite.DEVIS_DEMANDE,
    montantEstimeDevis: 25000,
    descriptionDevis: 'Contrat cadre annuel — partenariat commercial complet',
    transformation: QualificationTransformation.TRANSFORME_CLIENT,
    dateQualification: '2026-06-20',
    qualifiePar: 'delegue-5',
  },
];

// ─── Métriques de présentation ────────────────────────────────────────────────

export const metriques: MetriquePresentation[] = [
  {
    id: 'metrique-1',
    supportId: 'support-1',
    rdvId: 'rdv-1',
    datePresentation: '2026-06-10T10:00:00',
    dureeTotal: 780, // 13 min
    dureeMinimaleAttendue: 1440, // 12 slides × 120s
    conforme: false,
    slides: Array.from({ length: 12 }, (_, i) => ({
      slideIndex: i,
      titreSlide: `Slide ${i + 1}`,
      tempsPasse: 65,
    })),
  },
  {
    id: 'metrique-2',
    supportId: 'support-2',
    rdvId: 'rdv-2',
    datePresentation: '2026-06-12T14:00:00',
    dureeTotal: 1100,
    dureeMinimaleAttendue: 960, // 8 slides × 120s
    conforme: true,
    slides: Array.from({ length: 8 }, (_, i) => ({
      slideIndex: i,
      titreSlide: `Slide ${i + 1}`,
      tempsPasse: 137,
    })),
  },
  {
    id: 'metrique-3',
    supportId: 'support-3',
    rdvId: 'rdv-3',
    datePresentation: '2026-06-05T09:30:00',
    dureeTotal: 640,
    dureeMinimaleAttendue: 1200, // 10 slides × 120s
    conforme: false,
    // Dernières slides expédiées bien plus vite que les premières — cas type "slide zappée".
    slides: Array.from({ length: 10 }, (_, i) => ({
      slideIndex: i,
      titreSlide: `Slide ${i + 1}`,
      tempsPasse: i < 5 ? 100 : 28,
    })),
  },
  {
    id: 'metrique-4',
    supportId: 'support-1',
    rdvId: 'rdv-4',
    datePresentation: '2026-06-08T11:00:00',
    dureeTotal: 1500,
    dureeMinimaleAttendue: 1440, // 12 slides × 120s
    conforme: true,
    slides: Array.from({ length: 12 }, (_, i) => ({
      slideIndex: i,
      titreSlide: `Slide ${i + 1}`,
      tempsPasse: 125,
    })),
  },
  {
    id: 'metrique-5',
    supportId: 'support-2',
    rdvId: 'rdv-5',
    datePresentation: '2026-06-15T16:00:00',
    dureeTotal: 700,
    dureeMinimaleAttendue: 960, // 8 slides × 120s
    conforme: false,
    slides: Array.from({ length: 8 }, (_, i) => ({
      slideIndex: i,
      titreSlide: `Slide ${i + 1}`,
      tempsPasse: 87,
    })),
  },
  {
    id: 'metrique-6',
    supportId: 'support-1',
    rdvId: 'rdv-10',
    datePresentation: '2026-06-20T11:00:00',
    dureeTotal: 1620,
    dureeMinimaleAttendue: 1440, // 12 slides × 120s
    conforme: true,
    slides: Array.from({ length: 12 }, (_, i) => ({
      slideIndex: i,
      titreSlide: `Slide ${i + 1}`,
      tempsPasse: 135,
    })),
  },
];

// ─── Opportunités ─────────────────────────────────────────────────────────────

export const opportunites: Opportunite[] = [
  {
    id: 'opp-1',
    professionnelId: 'pro-2',
    delegueId: 'delegue-1',
    titre: 'Contrat gestion flotte logistique — Transport Lagunaire',
    montantEstime: 15000,
    probabilite: 60,
    etape: OpportuniteEtape.DEVIS_ENVOYE,
    rdvIds: ['rdv-2'],
    devis: [
      {
        id: 'devis-1',
        opportuniteId: 'opp-1',
        montant: 15000,
        dateEnvoi: '2026-06-14',
        statut: DevisStatut.EN_ATTENTE,
        description: 'Contrat annuel gestion de flotte logistique',
      },
    ],
    notes: [
      {
        id: 'note-1',
        contenu: 'Prospect très réceptif, à relancer début juillet.',
        auteurId: 'delegue-1',
        date: '2026-06-12',
      },
    ],
    dateDerniereMaj: '2026-06-14',
    dateCreation: '2026-06-12',
  },
  {
    id: 'opp-2',
    professionnelId: 'pro-19',
    delegueId: 'delegue-4',
    titre: 'Prestation conseil logistique portuaire — Port Logistics San-Pédro',
    montantEstime: 8500,
    probabilite: 45,
    etape: OpportuniteEtape.IDENTIFIEE,
    rdvIds: ['rdv-5'],
    devis: [],
    notes: [],
    dateDerniereMaj: '2026-06-15',
    dateCreation: '2026-06-15',
  },
  {
    id: 'opp-3',
    professionnelId: 'pro-16',
    delegueId: 'delegue-3',
    titre: 'Partenariat énergie renouvelable — Énergie Savane CI',
    montantEstime: 20000,
    probabilite: 30,
    etape: OpportuniteEtape.IDENTIFIEE,
    rdvIds: ['rdv-4'],
    devis: [],
    notes: [
      {
        id: 'note-2',
        contenu: 'Prospect intéressé mais budget à valider en interne — relance prévue fin juillet.',
        auteurId: 'delegue-3',
        date: '2026-06-08',
      },
    ],
    dateDerniereMaj: '2026-06-08',
    dateCreation: '2026-06-08',
  },
  {
    id: 'opp-4',
    professionnelId: 'pro-21',
    delegueId: 'delegue-5',
    titre: 'Contrat cadre annuel — Kouamé & Frères',
    montantEstime: 25000,
    probabilite: 100,
    etape: OpportuniteEtape.GAGNEE,
    rdvIds: ['rdv-10'],
    devis: [
      {
        id: 'devis-2',
        opportuniteId: 'opp-4',
        montant: 25000,
        dateEnvoi: '2026-06-18',
        statut: DevisStatut.ACCEPTE,
        description: 'Contrat cadre annuel — partenariat commercial complet',
      },
    ],
    notes: [],
    dateDerniereMaj: '2026-06-20',
    dateCreation: '2026-06-20',
  },
];
