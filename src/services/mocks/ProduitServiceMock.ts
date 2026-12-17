import type { ProduitPharmaceutiqueInput, ProduitService } from '@/services/api/ProduitService';
import type { ProduitPharmaceutique } from '@/types';
import { deepClone, delay, generateId, notFound } from './_utils';
import { produitsPharmaceutiques } from './professionnelsData';
import { professionnelsMock } from './ProfessionnelServiceMock';

const produits: ProduitPharmaceutique[] = deepClone(produitsPharmaceutiques);

/** Référentiel mocké en mémoire, partagé avec ProfessionnelServiceMock (contrôle des produits associés). */
export function produitsMock(): ProduitPharmaceutique[] {
  return produits;
}

function nombreProfessionnels(id: string): number {
  return professionnelsMock().filter((p) => p.produitIds?.includes(id)).length;
}

function avecCompteur(p: ProduitPharmaceutique): ProduitPharmaceutique {
  return { ...p, nombreProfessionnels: nombreProfessionnels(p.id) };
}

function verifierNomLibre(nom: string, saufId?: string) {
  const existe = produits.some((p) => p.id !== saufId && p.nom.toLowerCase() === nom.toLowerCase());
  if (existe) throw new Error(`Un produit nommé « ${nom} » existe déjà.`);
}

export class ProduitServiceMock implements ProduitService {
  async getAll(): Promise<ProduitPharmaceutique[]> {
    await delay();
    return [...produits].sort((a, b) => a.nom.localeCompare(b.nom, 'fr')).map(avecCompteur);
  }

  async create(data: ProduitPharmaceutiqueInput): Promise<ProduitPharmaceutique> {
    await delay();
    const nom = data.nom.trim();
    verifierNomLibre(nom);
    const produit: ProduitPharmaceutique = { ...data, nom, id: generateId('prod'), nombreProfessionnels: 0 };
    produits.push(produit);
    return produit;
  }

  async update(id: string, data: ProduitPharmaceutiqueInput): Promise<ProduitPharmaceutique> {
    await delay();
    const idx = produits.findIndex((p) => p.id === id);
    if (idx < 0) notFound('Produit pharmaceutique', id);
    const nom = data.nom.trim();
    verifierNomLibre(nom, id);
    produits[idx] = { ...produits[idx], ...data, nom };
    return avecCompteur(produits[idx]);
  }

  async delete(id: string): Promise<void> {
    await delay();
    const idx = produits.findIndex((p) => p.id === id);
    if (idx < 0) notFound('Produit pharmaceutique', id);
    const nb = nombreProfessionnels(id);
    if (nb > 0) {
      throw new Error(
        `Impossible de supprimer « ${produits[idx].nom} » : ${nb} professionnel(s) de santé le prescrivent. Désactivez-le plutôt.`,
      );
    }
    produits.splice(idx, 1);
  }
}
