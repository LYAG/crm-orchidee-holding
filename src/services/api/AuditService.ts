import type { EvenementAudit, ExportClient, FiltresAudit, ResumeConnexions } from '@/types/audit';
import type { PageResponse } from '@/types/pagination';

export interface AuditService {
  /** À appeler au moment de chaque export fait dans le navigateur (voir src/lib/audit.ts). */
  enregistrerExport(exportClient: ExportClient): Promise<void>;
  /** Administrateur, ou manager autorisé (code JOURNAL_AUDIT) limité à son équipe. `page` 0-indexé. */
  rechercher(filtres: FiltresAudit, page: number, taille: number): Promise<PageResponse<EvenementAudit>>;
  getResumeConnexions(utilisateurId: string, du?: string, au?: string): Promise<ResumeConnexions>;
  /** CSV du journal, mêmes filtres ; l'export est lui-même tracé côté serveur. */
  exporterCsv(filtres: FiltresAudit): Promise<Blob>;
}
