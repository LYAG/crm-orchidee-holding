'use client';

import { SwapOutlined } from '@ant-design/icons';
import {
  Alert,
  Button,
  Checkbox,
  Descriptions,
  Empty,
  Form,
  Modal,
  Result,
  Select,
  Space,
  Spin,
  Table,
  Typography,
} from 'antd';
import { useEffect, useState } from 'react';
import { UserRole } from '@/lib/constants';
import { transfertPortefeuilleService } from '@/services';
import type { Utilisateur } from '@/types';
import type {
  ApercuTransfert,
  ConflitRdv,
  ResultatTransfert,
  TransfertPortefeuille,
  VolumesTransfert,
} from '@/types/transferts';

const { Text } = Typography;

const LIBELLES_VOLUMES: [keyof VolumesTransfert, string][] = [
  ['professionnels', 'Professionnels de santé'],
  ['rdvAVenir', 'RDV à venir'],
  ['rdvPasses', 'RDV passés ou annulés'],
  ['qualifications', 'Qualifications de RDV'],
  ['actionsMarketing', 'Actions marketing réalisées'],
  ['opportunitesEnCours', 'Opportunités en cours'],
  ['opportunitesCloturees', 'Opportunités clôturées'],
  ['demandesValidation', 'Demandes de validation'],
  ['joursTournee', 'Jours de tournée'],
  ['zonesAjoutees', 'Zones ajoutées au remplaçant'],
];

function formatDate(iso: string) {
  return new Date(iso).toLocaleString('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

const messageErreur = (err: unknown) =>
  err instanceof Error ? err.message : 'Une erreur est survenue. Réessayez.';

/** Les zones ne comptent pas : ce sont des droits de couverture, pas des données. */
function estVide(volumes: VolumesTransfert) {
  return LIBELLES_VOLUMES.every(([cle]) => cle === 'zonesAjoutees' || volumes[cle] === 0);
}

function Volumes({ volumes }: { volumes: VolumesTransfert }) {
  return (
    <Descriptions
      size="small"
      bordered
      column={{ xs: 1, sm: 2 }}
      items={LIBELLES_VOLUMES.map(([cle, label]) => ({
        key: cle,
        label,
        children: <Text strong>{volumes[cle]}</Text>,
      }))}
    />
  );
}

function Conflits({ conflits, transferes }: { conflits: ConflitRdv[]; transferes: boolean }) {
  if (conflits.length === 0) return null;
  return (
    <Alert
      type="warning"
      showIcon
      title={
        conflits.length === 1
          ? '1 RDV tombe en même temps qu’un RDV du remplaçant'
          : `${conflits.length} RDV tombent en même temps que des RDV du remplaçant`
      }
      description={
        <>
          <div>
            {transferes
              ? 'Transfert fait, horaire d’origine conservé. À replanifier :'
              : 'L’horaire d’origine sera conservé. À replanifier après le transfert :'}
          </div>
          <ul style={{ margin: '8px 0 0', paddingLeft: 18, maxHeight: 140, overflowY: 'auto' }}>
            {conflits.map((c) => (
              <li key={c.rdvId}>
                {formatDate(c.dateHeure)} : {c.professionnelNom} (en même temps que{' '}
                {c.professionnelExistantNom}, {formatDate(c.dateHeureExistant)})
              </li>
            ))}
          </ul>
        </>
      }
    />
  );
}

/** Monté avec `key={source.id}` : l'état repart de zéro à chaque ouverture. */
export function TransfertPortefeuilleModal({
  source,
  utilisateurs,
  onClose,
  onTransfere,
}: {
  source: Utilisateur;
  utilisateurs: Utilisateur[];
  onClose: () => void;
  onTransfere: () => void;
}) {
  const [destinataireId, setDestinataireId] = useState<string>();
  const [apercu, setApercu] = useState<ApercuTransfert | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [desactiver, setDesactiver] = useState(false);
  const [confirme, setConfirme] = useState(false);
  const [enCours, setEnCours] = useState(false);
  const [resultat, setResultat] = useState<ResultatTransfert | null>(null);

  const nomSource = `${source.prenom} ${source.nom}`;
  const destinataire = utilisateurs.find((u) => u.id === destinataireId);
  const nomDestinataire = destinataire ? `${destinataire.prenom} ${destinataire.nom}` : '';
  const candidats = utilisateurs.filter(
    (u) => u.role === UserRole.DELEGUE && u.actif !== false && u.id !== source.id,
  );

  useEffect(() => {
    if (!destinataireId) return;
    // Ignore la réponse d'un destinataire qui n'est plus celui sélectionné.
    let perime = false;
    transfertPortefeuilleService
      .apercu(source.id, destinataireId)
      .then((a) => {
        if (!perime) setApercu(a);
      })
      .catch((err) => {
        if (!perime) setErreur(messageErreur(err));
      });
    return () => {
      perime = true;
    };
  }, [source.id, destinataireId]);

  function choisirDestinataire(id: string) {
    setDestinataireId(id);
    setApercu(null);
    setErreur(null);
    setConfirme(false);
  }

  async function transferer() {
    if (!destinataireId) return;
    setEnCours(true);
    setErreur(null);
    try {
      setResultat(
        await transfertPortefeuilleService.transferer(source.id, destinataireId, desactiver),
      );
      onTransfere();
    } catch (err) {
      setErreur(messageErreur(err));
    } finally {
      setEnCours(false);
    }
  }

  const vide = apercu !== null && estVide(apercu.volumes);

  return (
    <Modal
      open
      width={680}
      title={
        <Space>
          <SwapOutlined style={{ color: '#0F6E52' }} />
          <span style={{ color: '#123832' }}>Transférer le portefeuille de {nomSource}</span>
        </Space>
      }
      onCancel={enCours ? undefined : onClose}
      closable={!enCours}
      mask={{ closable: false }}
      footer={
        resultat ? (
          <Button type="primary" onClick={onClose}>
            Terminé
          </Button>
        ) : (
          <>
            <Button onClick={onClose} disabled={enCours}>
              Annuler
            </Button>
            <Button
              type="primary"
              danger
              onClick={transferer}
              loading={enCours}
              disabled={!apercu || vide || !confirme}
            >
              Transférer le portefeuille
            </Button>
          </>
        )
      }
    >
      {resultat ? (
        <Space orientation="vertical" size={16} style={{ width: '100%' }}>
          <Result
            status="success"
            style={{ padding: '8px 0' }}
            title="Portefeuille transféré"
            subTitle={`${resultat.transfert.destinataireNom} a repris toutes les données de ${resultat.transfert.sourceNom}, historique compris.${
              resultat.transfert.compteSourceDesactive
                ? ` Le compte de ${resultat.transfert.sourceNom} est désactivé.`
                : ''
            }`}
          />
          <Volumes volumes={resultat.transfert.volumes} />
          <Conflits conflits={resultat.conflits} transferes />
          <Alert
            type="warning"
            showIcon
            title={`Pensez au téléphone de ${resultat.transfert.sourceNom}`}
            description="L’application mobile garde une copie locale des données déjà synchronisées. Avant son départ, ouvrez Réglages dans l’application et choisissez « Réinitialiser les données locales »."
          />
        </Space>
      ) : (
        <Space orientation="vertical" size={16} style={{ width: '100%', marginTop: 8 }}>
          <Text type="secondary">
            Le remplaçant reçoit les professionnels de santé, les RDV et tout l’historique ;{' '}
            {nomSource} n’y aura plus accès. Ses notes, objectifs, formations, messages et ordres de
            mission restent à son nom, ainsi que ses statistiques passées.
          </Text>

          <Form layout="vertical">
            <Form.Item label="Délégué qui reprend le portefeuille" style={{ marginBottom: 0 }}>
              <Select
                showSearch={{ optionFilterProp: 'label' }}
                placeholder="Sélectionner un délégué"
                value={destinataireId}
                onChange={choisirDestinataire}
                disabled={enCours}
                notFoundContent="Aucun autre délégué actif"
                options={candidats.map((u) => ({
                  value: u.id,
                  label: `${u.prenom} ${u.nom}`,
                }))}
              />
            </Form.Item>
          </Form>

          {destinataireId && !apercu && !erreur && (
            <div style={{ textAlign: 'center', padding: 24 }}>
              <Spin />
            </div>
          )}

          {apercu && vide && (
            <Alert
              type="info"
              showIcon
              title={`${nomSource} n’a aucune donnée à transférer.`}
            />
          )}

          {apercu && !vide && (
            <>
              <Volumes volumes={apercu.volumes} />
              <Conflits conflits={apercu.conflits} transferes={false} />
              {apercu.missionsNonCloturees > 0 && (
                <Alert
                  type="info"
                  showIcon
                  title={`Ordres de mission non clôturés de ${nomSource} : ${apercu.missionsNonCloturees}`}
                  description="Ils sont nominatifs (frais, avance de fonds) et ne sont pas transférés. Pensez à les solder."
                />
              )}
              <Alert
                type="info"
                showIcon
                title={`Demandez d’abord à ${nomSource} de synchroniser son téléphone`}
                description="Ce qui n’a pas encore été envoyé depuis l’application mobile ne sera pas transféré."
              />
              <Space orientation="vertical" size={8}>
                <Checkbox
                  checked={desactiver}
                  disabled={enCours}
                  onChange={(e) => setDesactiver(e.target.checked)}
                >
                  Désactiver aussi le compte de {nomSource} (connexion bloquée, réactivable ensuite)
                </Checkbox>
                <Checkbox
                  checked={confirme}
                  disabled={enCours}
                  onChange={(e) => setConfirme(e.target.checked)}
                >
                  Je confirme le transfert de toutes ces données de {nomSource} à {nomDestinataire}
                </Checkbox>
              </Space>
            </>
          )}

          {erreur && <Alert type="error" showIcon title={erreur} />}
        </Space>
      )}
    </Modal>
  );
}

export function HistoriqueTransfertsModal({ onClose }: { onClose: () => void }) {
  const [transferts, setTransferts] = useState<TransfertPortefeuille[] | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);

  useEffect(() => {
    transfertPortefeuilleService
      .getHistorique()
      .then(setTransferts)
      .catch((err) => setErreur(messageErreur(err)));
  }, []);

  return (
    <Modal open width={860} title="Historique des transferts" onCancel={onClose} footer={null}>
      {erreur ? (
        <Alert type="error" showIcon title={erreur} />
      ) : (
        <Table<TransfertPortefeuille>
          rowKey="id"
          size="small"
          loading={!transferts}
          dataSource={transferts ?? []}
          pagination={{ pageSize: 10, hideOnSinglePage: true }}
          scroll={{ x: 700 }}
          locale={{ emptyText: <Empty description="Aucun transfert pour le moment" /> }}
          expandable={{ expandedRowRender: (t) => <Volumes volumes={t.volumes} /> }}
          columns={[
            { title: 'Date', dataIndex: 'dateTransfert', render: formatDate },
            { title: 'De', dataIndex: 'sourceNom' },
            { title: 'Vers', dataIndex: 'destinataireNom' },
            {
              title: 'Professionnels',
              dataIndex: ['volumes', 'professionnels'],
              align: 'right',
            },
            {
              title: 'Compte sortant',
              dataIndex: 'compteSourceDesactive',
              render: (d: boolean) => (d ? 'Désactivé' : 'Resté actif'),
            },
            { title: 'Effectué par', dataIndex: 'auteurNom' },
          ]}
        />
      )}
    </Modal>
  );
}
