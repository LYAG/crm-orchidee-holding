import type { AuditService } from '@/services/api/AuditService';
import type { EvenementAudit, ExportClient, FiltresAudit, ResumeConnexions } from '@/types/audit';
import type { PageResponse } from '@/types/pagination';
import { apiFetch, apiFetchBlob } from './httpClient';

/** Les listes (types, sources) partent en paramètres répétés, comme l'attend Spring. */
function filtresQs(f: FiltresAudit, extra: Record<string, string | number> = {}): string {
  const p = new URLSearchParams();
  const simples: Record<string, string | number | undefined> = {
    utilisateurId: f.utilisateurId,
    role: f.role,
    du: f.du,
    au: f.au,
    recherche: f.recherche?.trim() || undefined,
    ...extra,
  };
  for (const [cle, valeur] of Object.entries(simples)) {
    if (valeur !== undefined && valeur !== '') p.append(cle, String(valeur));
  }
  f.types?.forEach((t) => p.append('types', t));
  f.sources?.forEach((s) => p.append('sources', s));
  const texte = p.toString();
  return texte ? `?${texte}` : '';
}

export class AuditServiceReal implements AuditService {
  async enregistrerExport(exportClient: ExportClient): Promise<void> {
    await apiFetch<void>('/audit/exports', { method: 'POST', body: JSON.stringify(exportClient) });
  }

  async rechercher(filtres: FiltresAudit, page: number, taille: number): Promise<PageResponse<EvenementAudit>> {
    return apiFetch<PageResponse<EvenementAudit>>(`/audit${filtresQs(filtres, { page, size: taille })}`);
  }

  async getResumeConnexions(utilisateurId: string, du?: string, au?: string): Promise<ResumeConnexions> {
    return apiFetch<ResumeConnexions>(`/audit/connexions/${utilisateurId}/resume${filtresQs({ du, au })}`);
  }

  async exporterCsv(filtres: FiltresAudit): Promise<Blob> {
    return apiFetchBlob(`/audit/export-csv${filtresQs(filtres)}`);
  }
}
