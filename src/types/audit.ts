// Journal d'audit : exports de données et connexions (web, mobile, mobile hors ligne).
import type { UserRole } from '@/lib/constants';

export type TypeEvenementAudit = 'EXPORT' | 'CONNEXION' | 'ECHEC_CONNEXION' | 'REPRISE_SESSION';

/** MOBILE_HORS_LIGNE : enregistré sur le téléphone sans réseau, reçu à la synchronisation. */
export type SourceAudit = 'WEB' | 'MOBILE' | 'MOBILE_HORS_LIGNE';

export type FormatExport = 'CSV' | 'EXCEL' | 'PDF';

export interface EvenementAudit {
  id: string;
  type: TypeEvenementAudit;
  utilisateurId: string | null;
  utilisateurNom: string | null;
  utilisateurEmail: string | null;
  role: UserRole | null;
  /** Heure réelle de l'événement (heure du téléphone pour une connexion hors ligne). */
  dateEvenement: string;
  /** Heure à laquelle le serveur l'a reçu. */
  dateReception: string;
  source: SourceAudit;
  ecran: string | null;
  format: FormatExport | null;
  filtres: string | null;
  nbLignes: number | null;
  detail: string | null;
  adresseIp: string | null;
  userAgent: string | null;
}

/** Export produit dans le navigateur (impression, PDF, Excel), à signaler au serveur. */
export interface ExportClient {
  ecran: string;
  format: FormatExport;
  /** Filtres actifs, en clair. */
  filtres?: string;
  nbLignes?: number;
}

/** Tous les champs sont facultatifs ; dates au format AAAA-MM-JJ, bornes incluses. */
export interface FiltresAudit {
  utilisateurId?: string;
  types?: TypeEvenementAudit[];
  sources?: SourceAudit[];
  role?: UserRole;
  du?: string;
  au?: string;
  recherche?: string;
}

export interface ResumeConnexions {
  utilisateurId: string;
  utilisateurNom: string | null;
  connexionsEnLigne: number;
  connexionsHorsLigne: number;
  reprisesSession: number;
  echecs: number;
  derniereConnexion: string | null;
  derniereConnexionHorsLigne: string | null;
}
