// Traçage des exports faits dans le navigateur (impressions, PDF, Excel) : ces fichiers ne
// passent pas par le serveur, qui ne peut donc pas les voir. Chaque export client doit appeler
// tracerExport au moment où il est produit ; imprimerRapport (src/lib/impression.ts) le fait
// déjà pour toutes les impressions. Les exports CSV servis par le backend sont tracés côté serveur.
import { auditService } from '@/services';
import type { ExportClient } from '@/types/audit';

/** N'interrompt jamais l'export : un échec d'enregistrement est seulement signalé en console. */
export function tracerExport(exportClient: ExportClient): Promise<void> {
  return auditService.enregistrerExport(exportClient).catch((err: unknown) => {
    console.warn("[journal d'audit] export non enregistré", err);
  });
}
