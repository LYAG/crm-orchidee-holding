import type {
  UtilisateurService,
  CreateUtilisateurDto,
  CreateUtilisateurResult,
  InvitationResultat,
  UpdateUtilisateurDto,
} from '@/services/api/UtilisateurService';
import type { UserRole } from '@/lib/constants';
import type { Utilisateur } from '@/types';
import type { PageResponse } from '@/types/pagination';
import { mockCredentials, utilisateurs } from './data';
import { delay, generateId, genererMotDePasse, notFound, paginer } from './_utils';
import { annulerInvitationsMock, creerInvitationMock } from './invitations';

export class UtilisateurServiceMock implements UtilisateurService {
  async getAll(): Promise<Utilisateur[]> {
    await delay();
    return utilisateurs.map((u) => ({ ...u }));
  }

  async getAllPagine(
    role: UserRole | undefined,
    page: number,
    pageSize: number,
  ): Promise<PageResponse<Utilisateur>> {
    await delay();
    const filtres = utilisateurs
      .filter((u) => !role || u.role === role)
      .map((u) => ({ ...u }))
      .sort((a, b) => a.nom.localeCompare(b.nom));
    return paginer(filtres, page, pageSize);
  }

  async getById(id: string): Promise<Utilisateur> {
    await delay();
    return { ...(utilisateurs.find((u) => u.id === id) ?? notFound('Utilisateur', id)) };
  }

  async getByRole(role: UserRole): Promise<Utilisateur[]> {
    await delay();
    return utilisateurs.filter((u) => u.role === role).map((u) => ({ ...u }));
  }

  /** L'équipe d'un manager = les délégués explicitement rattachés à lui (champ managerId), pas un chevauchement de zones. */
  async getDeleguesByManager(managerId: string): Promise<Utilisateur[]> {
    await delay();
    return utilisateurs
      .filter((u) => u.role === 'DELEGUE' && u.managerId === managerId)
      .map((u) => ({ ...u }));
  }

  async create(data: CreateUtilisateurDto): Promise<CreateUtilisateurResult> {
    await delay();
    if (utilisateurs.find((u) => u.email === data.email)) {
      throw new Error('Un utilisateur avec cet e-mail existe déjà.');
    }
    const newUser: Utilisateur = { ...data, id: generateId('user') };
    utilisateurs.push(newUser);
    // Pas de mot de passe : le compte s'active avec le lien de création.
    return {
      utilisateur: { ...newUser },
      motDePasseGenere: null,
      invitation: creerInvitationMock(newUser.email),
    };
  }

  async update(id: string, data: UpdateUtilisateurDto): Promise<Utilisateur> {
    await delay();
    const idx = utilisateurs.findIndex((u) => u.id === id);
    if (idx < 0) notFound('Utilisateur', id);
    const ancienEmail = utilisateurs[idx].email;
    utilisateurs[idx] = { ...utilisateurs[idx], ...data };
    // Le mot de passe est rattaché à l'e-mail : le faire suivre si celui-ci change.
    if (data.email && data.email !== ancienEmail && mockCredentials[ancienEmail]) {
      mockCredentials[data.email] = mockCredentials[ancienEmail];
      delete mockCredentials[ancienEmail];
    }
    return { ...utilisateurs[idx] };
  }

  async delete(id: string): Promise<void> {
    await delay();
    const idx = utilisateurs.findIndex((u) => u.id === id);
    if (idx < 0) notFound('Utilisateur', id);

    // Un délégué qui pointait sur ce manager (responsable) perd la référence.
    utilisateurs.forEach((u) => {
      if (u.managerId === id) u.managerId = undefined;
    });

    delete mockCredentials[utilisateurs[idx].email];
    utilisateurs.splice(idx, 1);
  }

  async changerActif(id: string, actif: boolean): Promise<Utilisateur> {
    await delay();
    const user = utilisateurs.find((u) => u.id === id);
    if (!user) notFound('Utilisateur', id);
    user.actif = actif;
    return { ...user };
  }

  async regenererMotDePasse(id: string): Promise<string> {
    await delay();
    const user = utilisateurs.find((u) => u.id === id);
    if (!user) notFound('Utilisateur', id);
    const motDePasseGenere = genererMotDePasse();
    mockCredentials[user.email] = motDePasseGenere;
    annulerInvitationsMock(user.email);
    return motDePasseGenere;
  }

  async envoyerInvitation(id: string): Promise<InvitationResultat> {
    await delay();
    const user = utilisateurs.find((u) => u.id === id);
    if (!user) notFound('Utilisateur', id);
    return creerInvitationMock(user.email);
  }
}
