import { UserRole } from '@/lib/constants';
import type { AuditService } from '@/services/api/AuditService';
import type { Utilisateur } from '@/types';
import type {
  EvenementAudit,
  ExportClient,
  FiltresAudit,
  ResumeConnexions,
  SourceAudit,
  TypeEvenementAudit,
} from '@/types/audit';
import type { PageResponse } from '@/types/pagination';
import { delay, generateId, paginer } from './_utils';
import { utilisateurs } from './data';

const SESSION_KEY = 'crm_mock_user';
const UA_WEB = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0 Safari/537.36';
const UA_MOBILE = 'okhttp/4.12.0 (Orchidée CRM mobile)';

const nom = (u: Utilisateur) => `${u.prenom} ${u.nom}`;

function utilisateurCourant(): Utilisateur | null {
  if (typeof sessionStorage === 'undefined') return null;
  try {
    const brut = sessionStorage.getItem(SESSION_KEY);
    return brut ? (JSON.parse(brut) as Utilisateur) : null;
  } catch {
    return null;
  }
}

function ligne(
  type: TypeEvenementAudit,
  u: Utilisateur | null,
  source: SourceAudit,
  date: Date,
  complement: Partial<EvenementAudit> = {},
): EvenementAudit {
  return {
    id: generateId('audit'),
    type,
    utilisateurId: u?.id ?? null,
    utilisateurNom: u ? nom(u) : null,
    utilisateurEmail: u?.email ?? null,
    role: u?.role ?? null,
    dateEvenement: date.toISOString(),
    dateReception: date.toISOString(),
    source,
    ecran: null,
    format: null,
    filtres: null,
    nbLignes: null,
    detail: null,
    adresseIp: source === 'WEB' ? '196.47.128.12' : '41.207.10.33',
    userAgent: source === 'WEB' ? UA_WEB : UA_MOBILE,
    ...complement,
  };
}

/** Deux semaines d'activité de démonstration, dont des connexions hors ligne reçues en retard. */
function genererHistorique(): EvenementAudit[] {
  const lignes: EvenementAudit[] = [];
  const maintenant = new Date();
  const jour = (decalage: number, h: number, m: number) => {
    const d = new Date(maintenant);
    d.setDate(d.getDate() - decalage);
    d.setHours(h, m, 0, 0);
    return d;
  };
  const admin = utilisateurs.find((u) => u.role === UserRole.ADMIN);
  const managers = utilisateurs.filter((u) => u.role === UserRole.MANAGER);
  const delegues = utilisateurs.filter((u) => u.role === UserRole.DELEGUE);

  for (let d = 13; d >= 1; d--) {
    const ouvre = new Date(jour(d, 0, 0)).getDay() % 6 !== 0;
    if (!ouvre) continue;
    if (admin) lignes.push(ligne('CONNEXION', admin, 'WEB', jour(d, 8, 5 + (d % 4))));
    managers.forEach((m, i) => lignes.push(ligne('CONNEXION', m, 'WEB', jour(d, 8, 20 + i * 7))));
    delegues.forEach((u, i) => {
      if ((d + i) % 3 === 0) {
        // Connexion sans réseau le matin, remontée à la synchro de midi.
        const date = jour(d, 7, 10 + i * 4);
        const recu = jour(d, 12, 30 + i);
        lignes.push(
          ligne('CONNEXION', u, 'MOBILE_HORS_LIGNE', date, {
            dateReception: recu.toISOString(),
            detail: `Heure du téléphone : ${date.toISOString()} · Appareil : Samsung Galaxy Tab A8 · Android 14`,
          }),
        );
        const reprise = jour(d, 14, 2 + i);
        lignes.push(
          ligne('REPRISE_SESSION', u, 'MOBILE_HORS_LIGNE', reprise, {
            dateReception: jour(d, 18, 45).toISOString(),
            detail: `Heure du téléphone : ${reprise.toISOString()} · Appareil : Samsung Galaxy Tab A8 · Android 14`,
          }),
        );
      } else {
        lignes.push(ligne('CONNEXION', u, 'MOBILE', jour(d, 7, 30 + i * 3)));
      }
    });
  }

  const delegue = delegues[0];
  if (delegue) {
    lignes.push(
      ligne('ECHEC_CONNEXION', delegue, 'MOBILE', jour(3, 7, 28), { detail: 'Mot de passe incorrect' }),
    );
  }
  lignes.push(
    ligne('ECHEC_CONNEXION', null, 'WEB', jour(2, 22, 41), {
      utilisateurEmail: 'inconnu@exemple.com',
      detail: 'Email inconnu',
    }),
  );
  const manager = managers[0];
  if (manager) {
    lignes.push(
      ligne('EXPORT', manager, 'WEB', jour(4, 16, 12), {
        ecran: 'Reporting équipe — Planning mensuel',
        format: 'PDF',
        filtres: 'Délégué : Kouassi N’Guessan · Mois : ce mois-ci',
        nbLignes: 18,
      }),
      ligne('EXPORT', manager, 'WEB', jour(2, 10, 3), {
        ecran: 'Formation — résultats',
        format: 'CSV',
        filtres: 'managerId=' + manager.id,
        nbLignes: 42,
      }),
    );
  }
  if (admin) {
    lignes.push(
      ligne('EXPORT', admin, 'WEB', jour(1, 9, 47), {
        ecran: 'Reporting équipe — professionnels',
        format: 'CSV',
        filtres: null,
        nbLignes: 312,
      }),
    );
  }
  return lignes;
}

export const journalAuditMock: EvenementAudit[] = genererHistorique();

/** Appelé par AuthServiceMock à chaque tentative de connexion. */
export function tracerConnexionMock(email: string, u: Utilisateur | null, motifEchec?: string): void {
  journalAuditMock.push(
    ligne(motifEchec ? 'ECHEC_CONNEXION' : 'CONNEXION', u, 'WEB', new Date(), {
      utilisateurEmail: u?.email ?? email,
      detail: motifEchec ?? null,
    }),
  );
}

/** Même périmètre que le backend : l'admin voit tout, un manager son équipe et lui-même. */
function visibles(): EvenementAudit[] {
  const moi = utilisateurCourant();
  if (!moi || moi.role === UserRole.ADMIN) return journalAuditMock;
  if (moi.role !== UserRole.MANAGER) {
    throw new Error("Vous n'avez pas les droits pour effectuer cette action.");
  }
  const ids = new Set([moi.id, ...utilisateurs.filter((u) => u.managerId === moi.id).map((u) => u.id)]);
  return journalAuditMock.filter((e) => e.utilisateurId !== null && ids.has(e.utilisateurId));
}

function debutJour(date: string): number {
  return new Date(`${date}T00:00:00`).getTime();
}

function filtrer(f: FiltresAudit): EvenementAudit[] {
  const motif = f.recherche?.trim().toLowerCase();
  return visibles()
    .filter((e) => !f.utilisateurId || e.utilisateurId === f.utilisateurId)
    .filter((e) => !f.types?.length || f.types.includes(e.type))
    .filter((e) => !f.sources?.length || f.sources.includes(e.source))
    .filter((e) => !f.role || e.role === f.role)
    .filter((e) => !f.du || new Date(e.dateEvenement).getTime() >= debutJour(f.du))
    .filter((e) => !f.au || new Date(e.dateEvenement).getTime() < debutJour(f.au) + 86_400_000)
    .filter(
      (e) =>
        !motif ||
        [e.utilisateurNom, e.utilisateurEmail, e.ecran].some((v) => v?.toLowerCase().includes(motif)),
    )
    .sort((a, b) => b.dateEvenement.localeCompare(a.dateEvenement));
}

const csv = (v: string | number | null) => {
  const s = v === null ? '' : String(v);
  return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export class AuditServiceMock implements AuditService {
  async enregistrerExport(exportClient: ExportClient): Promise<void> {
    await delay(100);
    if (!exportClient.ecran?.trim()) throw new Error("Indiquez l'écran ou le rapport exporté.");
    journalAuditMock.push(
      ligne('EXPORT', utilisateurCourant(), 'WEB', new Date(), {
        ecran: exportClient.ecran.trim(),
        format: exportClient.format,
        filtres: exportClient.filtres?.trim() || null,
        nbLignes: exportClient.nbLignes ?? null,
      }),
    );
  }

  async rechercher(
    filtres: FiltresAudit,
    page: number,
    taille: number,
  ): Promise<PageResponse<EvenementAudit>> {
    await delay();
    return paginer(
      filtrer(filtres).map((e) => ({ ...e })),
      page,
      taille,
    );
  }

  async getResumeConnexions(utilisateurId: string, du?: string, au?: string): Promise<ResumeConnexions> {
    await delay();
    const lignes = filtrer({
      utilisateurId,
      du,
      au,
      types: ['CONNEXION', 'REPRISE_SESSION', 'ECHEC_CONNEXION'],
    });
    if (lignes.length === 0 && !visibles().some((e) => e.utilisateurId === utilisateurId)) {
      const moi = utilisateurCourant();
      const u = utilisateurs.find((x) => x.id === utilisateurId);
      if (moi?.role === UserRole.MANAGER && u?.managerId !== moi.id && u?.id !== moi.id) {
        throw new Error(
          'Cet utilisateur ne fait pas partie de votre équipe : son journal de connexions ne vous est pas accessible.',
        );
      }
    }
    const connexions = lignes.filter((e) => e.type !== 'ECHEC_CONNEXION');
    const u = utilisateurs.find((x) => x.id === utilisateurId);
    return {
      utilisateurId,
      utilisateurNom: u ? nom(u) : (lignes[0]?.utilisateurNom ?? null),
      connexionsEnLigne: lignes.filter((e) => e.type === 'CONNEXION' && e.source !== 'MOBILE_HORS_LIGNE').length,
      connexionsHorsLigne: lignes.filter((e) => e.type === 'CONNEXION' && e.source === 'MOBILE_HORS_LIGNE')
        .length,
      reprisesSession: lignes.filter((e) => e.type === 'REPRISE_SESSION').length,
      echecs: lignes.filter((e) => e.type === 'ECHEC_CONNEXION').length,
      derniereConnexion: connexions[0]?.dateEvenement ?? null,
      derniereConnexionHorsLigne:
        connexions.find((e) => e.source === 'MOBILE_HORS_LIGNE')?.dateEvenement ?? null,
    };
  }

  async exporterCsv(filtres: FiltresAudit): Promise<Blob> {
    await delay();
    const lignes = filtrer(filtres);
    const entete =
      "Date de l'événement;Reçu par le serveur;Type;Source;Utilisateur;Email;Rôle;Écran exporté;Format;Filtres;Lignes exportées;Détail";
    const corps = lignes.map((e) =>
      [
        new Date(e.dateEvenement).toLocaleString('fr-FR'),
        new Date(e.dateReception).toLocaleString('fr-FR'),
        e.type,
        e.source,
        e.utilisateurNom,
        e.utilisateurEmail,
        e.role,
        e.ecran,
        e.format,
        e.filtres,
        e.nbLignes,
        e.detail,
      ]
        .map(csv)
        .join(';'),
    );
    await this.enregistrerExport({ ecran: "Journal d'audit", format: 'CSV', nbLignes: lignes.length });
    return new Blob([`\uFEFF${[entete, ...corps].join('\n')}\n`], { type: 'text/csv;charset=utf-8' });
  }
}
