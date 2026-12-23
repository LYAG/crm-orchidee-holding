'use client';

import { Spin } from 'antd';
import { useParams, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { rdvService, supportService } from '@/services';
import { PresentationMode, type SupportDuRdvAPresenter } from '@/features/supports/PresentationMode';
import type { ParametresApp, SupportCommercial } from '@/types';

export function PresentationClient() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const rdvId = searchParams.get('rdvId') ?? undefined;

  // Le support est rattaché à l'identifiant pour lequel il a été chargé : en passant au support
  // suivant du RDV (même route, autre identifiant), on n'affiche jamais l'ancien le temps du
  // chargement.
  const [charge, setCharge] = useState<{ id: string; support: SupportCommercial } | null>(null);
  const [parametres, setParametres] = useState<ParametresApp | null>(null);
  const [supportsDuRdv, setSupportsDuRdv] = useState<SupportDuRdvAPresenter[]>([]);

  useEffect(() => {
    if (!params.id) return;
    let annule = false;
    Promise.all([supportService.getById(params.id), supportService.getParametres()])
      .then(([s, p]) => {
        if (annule) return;
        setCharge({ id: params.id, support: s });
        setParametres(p);
      })
      .catch(() => {});
    return () => {
      annule = true;
    };
  }, [params.id]);

  // Supports du RDV, dans l'ordre choisi à la planification : permettent d'enchaîner sur les
  // suivants à la fin de chaque présentation. Un support retiré du catalogue est ignoré.
  useEffect(() => {
    if (!rdvId) return;
    let annule = false;
    rdvService
      .getById(rdvId)
      .then((rdv) =>
        Promise.all(
          rdv.supportIds.map((id) =>
            supportService
              .getById(id)
              .then((s): SupportDuRdvAPresenter => ({ id, titre: s.titre }))
              .catch(() => null),
          ),
        ),
      )
      .then((liste) => {
        if (!annule) setSupportsDuRdv(liste.filter((s): s is SupportDuRdvAPresenter => !!s));
      })
      .catch(() => {});
    return () => {
      annule = true;
    };
  }, [rdvId]);

  const support = charge?.id === params.id ? charge.support : null;

  if (!support || !parametres) {
    return (
      <div
        style={{
          position: 'fixed',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#111',
          zIndex: 9999,
        }}
      >
        <Spin size="large" />
      </div>
    );
  }

  return (
    <PresentationMode
      // Nouvelle présentation pour chaque support : chronomètres et pages repartent de zéro.
      key={support.id}
      support={support}
      rdvId={rdvId}
      supportsDuRdv={supportsDuRdv}
      tempsMoyenParSlide={parametres.tempsMoyenParSlide}
    />
  );
}
