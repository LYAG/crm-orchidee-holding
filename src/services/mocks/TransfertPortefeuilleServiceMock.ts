import type { TransfertPortefeuilleService } from '@/services/api/TransfertPortefeuilleService';
import type { RendezVous, Utilisateur } from '@/types';
import { OpportuniteEtape, RdvStatut, StatutDemandeValidation } from '@/types';
import type {
  ApercuTransfert,
  ConflitRdv,
  ResultatTransfert,
  TransfertPortefeuille,
  VolumesTransfert,
} from '@/types/transferts';
import { delay, generateId, notFound } from './_utils';
import { utilisateurs } from './data';
import { opportunitesMock } from './OpportuniteServiceMock';
import {
  demandesValidationMock,
  gestesRealisesMock,
  joursTourneeMock,
  professionnelsMock,
} from './ProfessionnelServiceMock';
import { rendezvousMock } from './RdvServiceMock';

const historique: TransfertPortefeuille[] = [];

const nom = (u: Utilisateur) => `${u.prenom} ${u.nom}`;

function nomProfessionnel(id: string): string {
  const p = professionnelsMock().find((x) => x.id === id);
  return p ? [p.prenom, p.nom].filter(Boolean).join(' ') : '—';
}

const ouvert = (r: RendezVous) =>
  (r.statut === RdvStatut.PLANIFIE || r.statut === RdvStatut.EN_COURS) &&
  new Date(r.dateHeure) >= new Date();

function fin(r: RendezVous): number {
  return new Date(r.dateHeure).getTime() + r.dureeMinutes * 60_000;
}

/** Mêmes refus que le backend. */
function verifier(sourceId: string, destinataireId: string): [Utilisateur, Utilisateur] {
  const source = utilisateurs.find((u) => u.id === sourceId) ?? notFound('Utilisateur', sourceId);
  if (source.role !== 'DELEGUE') {
    throw new Error("Seul le portefeuille d'un délégué peut être transféré.");
  }
  if (sourceId === destinataireId) {
    throw new Error(
      `Choisissez un autre délégué : le portefeuille appartient déjà à ${nom(source)}.`,
    );
  }
  const destinataire = utilisateurs.find((u) => u.id === destinataireId);
  if (!destinataire) {
    throw new Error("Le destinataire choisi n'existe plus. Rechargez la page.");
  }
  if (destinataire.role !== 'DELEGUE') {
    throw new Error(
      `${nom(destinataire)} n'est pas un délégué et ne peut pas recevoir de portefeuille.`,
    );
  }
  if (destinataire.actif === false) {
    throw new Error(
      `Le compte de ${nom(destinataire)} est désactivé. Réactivez-le ou choisissez un autre délégué.`,
    );
  }
  return [source, destinataire];
}

function compter(source: Utilisateur, destinataire: Utilisateur): VolumesTransfert {
  const aSource = (x: { delegueId?: string }) => x.delegueId === source.id;
  const rdv = rendezvousMock.filter(aSource);
  const opps = opportunitesMock.filter(aSource);
  const cloturees = opps.filter((o) =>
    [OpportuniteEtape.GAGNEE, OpportuniteEtape.PERDUE].includes(o.etape),
  ).length;
  const aVenir = rdv.filter(ouvert).length;
  return {
    professionnels: professionnelsMock().filter(aSource).length,
    rdvAVenir: aVenir,
    rdvPasses: rdv.length - aVenir,
    qualifications: rdv.filter((r) => r.qualifie).length,
    actionsMarketing: gestesRealisesMock.filter(aSource).length,
    opportunitesEnCours: opps.length - cloturees,
    opportunitesCloturees: cloturees,
    demandesValidation: demandesValidationMock.filter(aSource).length,
    joursTournee: joursTourneeMock.filter(aSource).length,
    zonesAjoutees: (source.zoneIds ?? []).filter((z) => !destinataire.zoneIds?.includes(z)).length,
  };
}

function chercherConflits(sourceId: string, destinataireId: string): ConflitRdv[] {
  const existants = rendezvousMock.filter((r) => r.delegueId === destinataireId && ouvert(r));
  return rendezvousMock
    .filter((r) => r.delegueId === sourceId && ouvert(r))
    .flatMap((r) => {
      const autre = existants.find(
        (e) => new Date(r.dateHeure).getTime() < fin(e) && new Date(e.dateHeure).getTime() < fin(r),
      );
      if (!autre) return [];
      return [
        {
          rdvId: r.id,
          dateHeure: r.dateHeure,
          professionnelNom: nomProfessionnel(r.professionnelId),
          dateHeureExistant: autre.dateHeure,
          professionnelExistantNom: nomProfessionnel(autre.professionnelId),
        },
      ];
    })
    .sort((a, b) => a.dateHeure.localeCompare(b.dateHeure));
}

export class TransfertPortefeuilleServiceMock implements TransfertPortefeuilleService {
  async apercu(sourceId: string, destinataireId: string): Promise<ApercuTransfert> {
    await delay();
    const [source, destinataire] = verifier(sourceId, destinataireId);
    return {
      volumes: compter(source, destinataire),
      conflits: chercherConflits(sourceId, destinataireId),
      // Les ordres de mission n'ont pas de version mockée (voir services/index.ts).
      missionsNonCloturees: 0,
    };
  }

  async transferer(
    sourceId: string,
    destinataireId: string,
    desactiverCompteSource: boolean,
  ): Promise<ResultatTransfert> {
    await delay();
    const [source, destinataire] = verifier(sourceId, destinataireId);
    const volumes = compter(source, destinataire);
    if (Object.entries(volumes).every(([cle, n]) => cle === 'zonesAjoutees' || n === 0)) {
      throw new Error(`${nom(source)} n'a aucune donnée à transférer.`);
    }
    const conflits = chercherConflits(sourceId, destinataireId);

    for (const demande of demandesValidationMock) {
      if (
        demande.statut === StatutDemandeValidation.EN_ATTENTE &&
        demande.donnees.delegueId === sourceId
      ) {
        demande.donnees = { ...demande.donnees, delegueId: destinataireId };
      }
    }
    for (const liste of [
      professionnelsMock(),
      rendezvousMock,
      gestesRealisesMock,
      opportunitesMock,
      demandesValidationMock,
    ] as { delegueId?: string }[][]) {
      for (const element of liste) {
        if (element.delegueId === sourceId) element.delegueId = destinataireId;
      }
    }

    // Planning de tournée : fusion par jour, comme côté backend.
    for (const jour of joursTourneeMock.filter((j) => j.delegueId === sourceId)) {
      const existant = joursTourneeMock.find(
        (j) => j.delegueId === destinataireId && j.jour === jour.jour,
      );
      if (existant) {
        existant.centreIds = [...new Set([...existant.centreIds, ...jour.centreIds])];
        joursTourneeMock.splice(joursTourneeMock.indexOf(jour), 1);
      } else {
        jour.delegueId = destinataireId;
      }
    }

    destinataire.zoneIds = [
      ...new Set([...(destinataire.zoneIds ?? []), ...(source.zoneIds ?? [])]),
    ];
    if (desactiverCompteSource) source.actif = false;

    const auteur = utilisateurs.find((u) => u.role === 'ADMIN');
    const transfert: TransfertPortefeuille = {
      id: generateId('transfert'),
      dateTransfert: new Date().toISOString(),
      auteurNom: auteur ? nom(auteur) : 'Administrateur',
      sourceId,
      sourceNom: nom(source),
      destinataireId,
      destinataireNom: nom(destinataire),
      volumes,
      nbConflitsRdv: conflits.length,
      compteSourceDesactive: desactiverCompteSource,
    };
    historique.unshift(transfert);
    return { transfert, conflits };
  }

  async getHistorique(): Promise<TransfertPortefeuille[]> {
    await delay();
    return historique.map((t) => ({ ...t }));
  }
}
