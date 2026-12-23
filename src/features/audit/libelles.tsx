import { Tag } from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { UserRole } from '@/lib/constants';
import { utilisateurService } from '@/services';
import type { Utilisateur } from '@/types';
import type { SourceAudit, TypeEvenementAudit } from '@/types/audit';

export const LIBELLES_TYPE: Record<TypeEvenementAudit, string> = {
  EXPORT: 'Export',
  CONNEXION: 'Connexion',
  ECHEC_CONNEXION: 'Échec de connexion',
  REPRISE_SESSION: 'Ouverture (session conservée)',
};

const COULEURS_TYPE: Record<TypeEvenementAudit, string> = {
  EXPORT: 'purple',
  CONNEXION: 'green',
  ECHEC_CONNEXION: 'red',
  REPRISE_SESSION: 'cyan',
};

export const LIBELLES_SOURCE: Record<SourceAudit, string> = {
  WEB: 'Web',
  MOBILE: 'Mobile — en ligne',
  MOBILE_HORS_LIGNE: 'Mobile — hors ligne',
};

const COULEURS_SOURCE: Record<SourceAudit, string> = {
  WEB: 'blue',
  MOBILE: 'geekblue',
  MOBILE_HORS_LIGNE: 'orange',
};

export function TagType({ type }: { type: TypeEvenementAudit }) {
  return <Tag color={COULEURS_TYPE[type]}>{LIBELLES_TYPE[type]}</Tag>;
}

export function TagSource({ source }: { source: SourceAudit }) {
  return <Tag color={COULEURS_SOURCE[source]}>{LIBELLES_SOURCE[source]}</Tag>;
}

/** Date et heure à la seconde : la chronologie des connexions doit être exacte. */
export function formatDateHeureSec(iso: string | null | undefined): string {
  return iso ? dayjs(iso).format('DD/MM/YYYY HH:mm:ss') : '—';
}

/** Écart notable entre l'événement et sa réception : connexion faite hors ligne, remontée plus tard. */
export function recuEnDiffere(dateEvenement: string, dateReception: string): boolean {
  return Math.abs(dayjs(dateReception).diff(dayjs(dateEvenement), 'minute')) >= 2;
}

export function periodeVersFiltres(periode: [Dayjs | null, Dayjs | null] | null): { du?: string; au?: string } {
  return {
    du: periode?.[0]?.format('YYYY-MM-DD'),
    au: periode?.[1]?.format('YYYY-MM-DD'),
  };
}

export function messageErreur(err: unknown, defaut: string): string {
  return err instanceof Error && err.message ? err.message : defaut;
}

export function telechargerBlob(blob: Blob, nomFichier: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nomFichier;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Utilisateurs que l'on peut filtrer : tous pour l'administrateur, l'équipe et soi-même pour un
 * manager (même périmètre que le backend).
 */
export function useUtilisateursVisibles(): Utilisateur[] {
  const { user } = useAuth();
  const [liste, setListe] = useState<Utilisateur[]>([]);

  useEffect(() => {
    if (!user) return;
    let annule = false;
    const chargement =
      user.role === UserRole.ADMIN
        ? utilisateurService.getAll()
        : utilisateurService.getDeleguesByManager(user.id).then((equipe) => [user, ...equipe]);
    chargement
      .then((u) => {
        if (!annule) setListe([...u].sort((a, b) => `${a.prenom} ${a.nom}`.localeCompare(`${b.prenom} ${b.nom}`)));
      })
      .catch(() => {
        if (!annule) setListe([]);
      });
    return () => {
      annule = true;
    };
  }, [user]);

  return liste;
}

export const LIBELLES_ROLE: Record<string, string> = {
  ADMIN: 'Administrateur',
  MANAGER: 'Manager',
  DELEGUE: 'Délégué',
};
