import type { ProduitPharmaceutiqueInput, ProduitService } from '@/services/api/ProduitService';
import type { ProduitPharmaceutique } from '@/types';
import { apiFetch } from './httpClient';

export class ProduitServiceReal implements ProduitService {
  async getAll(): Promise<ProduitPharmaceutique[]> {
    return apiFetch<ProduitPharmaceutique[]>('/produits-pharmaceutiques');
  }

  async create(data: ProduitPharmaceutiqueInput): Promise<ProduitPharmaceutique> {
    return apiFetch<ProduitPharmaceutique>('/produits-pharmaceutiques', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async update(id: string, data: ProduitPharmaceutiqueInput): Promise<ProduitPharmaceutique> {
    return apiFetch<ProduitPharmaceutique>(`/produits-pharmaceutiques/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async delete(id: string): Promise<void> {
    await apiFetch<void>(`/produits-pharmaceutiques/${id}`, { method: 'DELETE' });
  }
}
