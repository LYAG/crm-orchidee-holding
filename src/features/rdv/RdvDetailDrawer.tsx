'use client';

import { PlayCircleOutlined } from '@ant-design/icons';
import { Button, Descriptions, Drawer, Space, Tag, Typography } from 'antd';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { produitService, professionnelService, supportService } from '@/services';
import type { ProduitPharmaceutique, ProfessionnelSante, RendezVous, SupportCommercial } from '@/types';
import { RdvStatut } from '@/types';
import { formatPotentielCas, STATUT_CONFIG } from '../professionnels/utils';

const { Text } = Typography;

const STATUT_COLORS: Record<RdvStatut, string> = {
  [RdvStatut.PLANIFIE]: 'blue',
  [RdvStatut.EN_COURS]: 'processing',
  [RdvStatut.REALISE]: 'green',
  [RdvStatut.ANNULE]: 'default',
};

const STATUT_LABELS: Record<RdvStatut, string> = {
  [RdvStatut.PLANIFIE]: 'Planifié',
  [RdvStatut.EN_COURS]: 'En cours',
  [RdvStatut.REALISE]: 'Réalisé',
  [RdvStatut.ANNULE]: 'Annulé',
};

interface Props {
  open: boolean;
  onClose: () => void;
  rdv: RendezVous | null;
  onEdit: () => void;
  onAnnuler: () => void;
}

/** Support rattaché au RDV ; null = retiré du catalogue ou introuvable depuis la planification. */
type SupportDuRdv = { id: string; support: SupportCommercial | null };

export function RdvDetailDrawer({ open, onClose, rdv, onEdit, onAnnuler }: Props) {
  const router = useRouter();
  // Données chargées, rattachées au RDV pour lequel elles l'ont été : en passant d'un RDV à un
  // autre, on n'affiche jamais le professionnel ou les supports du précédent.
  const [proCharge, setProCharge] = useState<{ rdvId: string; valeur: ProfessionnelSante } | null>(null);
  const [supportsCharges, setSupportsCharges] = useState<{ rdvId: string; valeur: SupportDuRdv[] } | null>(null);
  const [produits, setProduits] = useState<ProduitPharmaceutique[]>([]);

  useEffect(() => {
    if (!rdv || !open) return;
    let annule = false;
    professionnelService
      .getProfessionnelById(rdv.professionnelId)
      .then((p) => !annule && setProCharge({ rdvId: rdv.id, valeur: p }))
      .catch(() => {});
    Promise.all(
      rdv.supportIds.map((id) =>
        supportService
          .getById(id)
          .then((support) => ({ id, support }))
          .catch(() => ({ id, support: null })),
      ),
    ).then((s) => !annule && setSupportsCharges({ rdvId: rdv.id, valeur: s }));
    produitService
      .getAll()
      .then((p) => !annule && setProduits(p))
      .catch(() => {});
    return () => {
      annule = true;
    };
  }, [rdv, open]);

  if (!rdv) return null;

  const professionnel = proCharge?.rdvId === rdv.id ? proCharge.valeur : null;
  const supports = supportsCharges?.rdvId === rdv.id ? supportsCharges.valeur : [];

  const isPasse = new Date(rdv.dateHeure) < new Date();
  const isAnnulable = rdv.statut === RdvStatut.PLANIFIE;
  const isEditable = rdv.statut === RdvStatut.PLANIFIE;
  const peutPresenter = !isPasse && rdv.statut === RdvStatut.PLANIFIE;

  const statutPro = professionnel ? STATUT_CONFIG[professionnel.statut] : null;
  const produitsPrescrits = (professionnel?.produitIds ?? [])
    .map((id) => produits.find((p) => p.id === id))
    .filter((p): p is ProduitPharmaceutique => !!p);

  function lancerPresentation(supportId: string) {
    onClose();
    router.push(`/supports/${supportId}/presentation?rdvId=${rdv!.id}`);
  }

  return (
    <Drawer
      title="Détail du rendez-vous"
      open={open}
      onClose={onClose}
      size={480}
      extra={
        <Space>
          {isEditable && (
            <Button onClick={onEdit}>Modifier</Button>
          )}
          {isAnnulable && (
            <Button danger onClick={onAnnuler}>Annuler</Button>
          )}
        </Space>
      }
    >
      <Space orientation="vertical" style={{ width: '100%' }} size="large">
        <Descriptions column={1} size="small">
          <Descriptions.Item label="Statut">
            <Tag color={STATUT_COLORS[rdv.statut]}>{STATUT_LABELS[rdv.statut]}</Tag>
          </Descriptions.Item>
          <Descriptions.Item label="Date & heure">
            {new Date(rdv.dateHeure).toLocaleString('fr-FR', {
              dateStyle: 'long',
              timeStyle: 'short',
            })}
          </Descriptions.Item>
          <Descriptions.Item label="Durée">
            {rdv.dureeMinutes} min
          </Descriptions.Item>
          <Descriptions.Item label="Professionnel de santé">
            {professionnel ? `${professionnel.titre ? professionnel.titre + ' ' : ''}${professionnel.nom} ${professionnel.prenom ?? ''}` : '—'}
          </Descriptions.Item>
          <Descriptions.Item label="Potentiel">
            {professionnel && statutPro ? (
              <Space size={8} wrap>
                <Tag style={{ color: statutPro.color, background: statutPro.bg, border: 'none', borderRadius: 6, fontWeight: 600 }}>
                  {statutPro.label}
                </Tag>
                <Text>{professionnel.potentielCas ? formatPotentielCas(professionnel.potentielCas) : 'Non renseigné'}</Text>
              </Space>
            ) : (
              '—'
            )}
          </Descriptions.Item>
          <Descriptions.Item label="Produits prescrits">
            {produitsPrescrits.length > 0 ? (
              <Space size={[4, 4]} wrap>
                {produitsPrescrits.map((p) => (
                  <Tag key={p.id} color="green" style={{ borderRadius: 6 }}>
                    {p.nom}
                  </Tag>
                ))}
              </Space>
            ) : (
              <Text type="secondary">Aucun renseigné</Text>
            )}
          </Descriptions.Item>
          {rdv.motifAnnulation && (
            <Descriptions.Item label="Motif annulation">
              {rdv.motifAnnulation}
            </Descriptions.Item>
          )}
          {rdv.notes && (
            <Descriptions.Item label="Notes">
              {rdv.notes}
            </Descriptions.Item>
          )}
        </Descriptions>

        <div>
          <Text strong style={{ display: 'block', marginBottom: 8 }}>
            {rdv.supportIds.length > 1 ? `Supports à présenter (${rdv.supportIds.length})` : 'Support à présenter'}
          </Text>
          <div style={{ border: '1px solid #E5E9E7', borderRadius: 8 }}>
            {supports.length === 0 && (
              <Text type="secondary" style={{ display: 'block', padding: '8px 12px' }}>
                Chargement…
              </Text>
            )}
            {supports.map(({ id, support }, index) => (
              <div
                key={id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  padding: '8px 12px',
                  borderTop: index === 0 ? 'none' : '1px solid #E5E9E7',
                }}
              >
                <Text>
                  {index + 1}.{' '}
                  {support ? `${support.titre} (${support.nombreSlides} slides)` : <Text type="secondary">Support retiré du catalogue</Text>}
                </Text>
                {peutPresenter && support && (
                  <Button type="link" size="small" icon={<PlayCircleOutlined />} onClick={() => lancerPresentation(id)}>
                    Présenter
                  </Button>
                )}
              </div>
            ))}
          </div>
        </div>

        {isPasse && rdv.statut === RdvStatut.REALISE && (
          <Button
            type="primary"
            block
            onClick={() => {
              onClose();
              router.push(`/rdv/${rdv.id}/qualification`);
            }}
          >
            {rdv.qualifie ? 'Voir la qualification' : 'Qualifier ce RDV'}
          </Button>
        )}
      </Space>
    </Drawer>
  );
}
