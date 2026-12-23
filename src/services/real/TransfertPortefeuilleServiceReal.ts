import type { TransfertPortefeuilleService } from '@/services/api/TransfertPortefeuilleService';
import type { ApercuTransfert, ResultatTransfert, TransfertPortefeuille } from '@/types/transferts';
import { apiFetch, qs } from './httpClient';

export class TransfertPortefeuilleServiceReal implements TransfertPortefeuilleService {
  async apercu(sourceId: string, destinataireId: string): Promise<ApercuTransfert> {
    return apiFetch<ApercuTransfert>(
      `/utilisateurs/${sourceId}/transfert-portefeuille/apercu${qs({ destinataireId })}`,
    );
  }

  async transferer(
    sourceId: string,
    destinataireId: string,
    desactiverCompteSource: boolean,
  ): Promise<ResultatTransfert> {
    return apiFetch<ResultatTransfert>(`/utilisateurs/${sourceId}/transfert-portefeuille`, {
      method: 'POST',
      body: JSON.stringify({ destinataireId, desactiverCompteSource }),
    });
  }

  async getHistorique(): Promise<TransfertPortefeuille[]> {
    return apiFetch<TransfertPortefeuille[]>('/transferts-portefeuille');
  }
}
