import type { ApercuTransfert, ResultatTransfert, TransfertPortefeuille } from '@/types/transferts';

/** Réservé à l'administrateur. */
export interface TransfertPortefeuilleService {
  /** Volumes et conflits de RDV, sans rien modifier. */
  apercu(sourceId: string, destinataireId: string): Promise<ApercuTransfert>;
  /** Tout ou rien : en cas d'erreur, aucune donnée n'est déplacée. */
  transferer(
    sourceId: string,
    destinataireId: string,
    desactiverCompteSource: boolean,
  ): Promise<ResultatTransfert>;
  /** Trace des transferts, le plus récent en premier. */
  getHistorique(): Promise<TransfertPortefeuille[]>;
}
