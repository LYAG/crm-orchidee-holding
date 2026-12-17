import type { ProduitPharmaceutique } from '@/types';

/** Champs saisis dans le référentiel ; `nombreProfessionnels` est calculé par le backend. */
export type ProduitPharmaceutiqueInput = Omit<ProduitPharmaceutique, 'id' | 'nombreProfessionnels'>;

/** Référentiel des produits pharmaceutiques de l'entreprise (lecture : tous ; écriture : administrateur). */
export interface ProduitService {
  /** Triés par nom. */
  getAll(): Promise<ProduitPharmaceutique[]>;
  create(data: ProduitPharmaceutiqueInput): Promise<ProduitPharmaceutique>;
  update(id: string, data: ProduitPharmaceutiqueInput): Promise<ProduitPharmaceutique>;
  /** Refusée tant qu'un professionnel prescrit le produit : le désactiver à la place. */
  delete(id: string): Promise<void>;
}
