'use client';

import { CloudOutlined, DisconnectOutlined, DownloadOutlined, ReloadOutlined } from '@ant-design/icons';
import { Alert, App, Button, Card, Col, DatePicker, Empty, Row, Select, Space, Statistic, Table, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import dayjs, { type Dayjs } from 'dayjs';
import { useCallback, useEffect, useState } from 'react';
import { UserRole } from '@/lib/constants';
import { auditService } from '@/services';
import type { EvenementAudit, FiltresAudit, ResumeConnexions, SourceAudit, TypeEvenementAudit } from '@/types/audit';
import {
  LIBELLES_ROLE,
  TagType,
  formatDateHeureSec,
  messageErreur,
  periodeVersFiltres,
  recuEnDiffere,
  telechargerBlob,
  useUtilisateursVisibles,
} from './libelles';

const { Text } = Typography;
const { RangePicker } = DatePicker;
const TAILLE_PAGE = 20;
const TYPES_CONNEXION: TypeEvenementAudit[] = ['CONNEXION', 'REPRISE_SESSION', 'ECHEC_CONNEXION'];

function Mode({ source }: { source: SourceAudit }) {
  if (source === 'MOBILE_HORS_LIGNE') {
    return (
      <Text style={{ color: '#D46B08' }}>
        <DisconnectOutlined /> Hors ligne (mobile)
      </Text>
    );
  }
  return (
    <Text style={{ color: '#0F6E52' }}>
      <CloudOutlined /> En ligne ({source === 'WEB' ? 'web' : 'mobile'})
    </Text>
  );
}

/**
 * Toutes les connexions d'un délégué avec leurs heures, en ligne comme hors ligne. Une connexion
 * hors ligne porte l'heure du téléphone et n'apparaît qu'après la synchronisation suivante.
 */
export function ConnexionsDelegue() {
  const { message } = App.useApp();
  const utilisateurs = useUtilisateursVisibles();
  const [utilisateurId, setUtilisateurId] = useState<string>();
  const [periode, setPeriode] = useState<[Dayjs | null, Dayjs | null] | null>([dayjs().subtract(30, 'day'), dayjs()]);
  const [page, setPage] = useState(1);

  const [resume, setResume] = useState<ResumeConnexions | null>(null);
  const [lignes, setLignes] = useState<EvenementAudit[]>([]);
  const [total, setTotal] = useState(0);
  const [chargement, setChargement] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [exportEnCours, setExportEnCours] = useState(false);

  const delegues = utilisateurs.filter((u) => u.role === UserRole.DELEGUE);
  const autres = utilisateurs.filter((u) => u.role !== UserRole.DELEGUE);
  const { du, au } = periodeVersFiltres(periode);
  const filtres: FiltresAudit = { utilisateurId, types: TYPES_CONNEXION, du, au };

  const charger = useCallback(() => {
    if (!utilisateurId) return;
    setChargement(true);
    Promise.all([
      auditService.getResumeConnexions(utilisateurId, du, au),
      auditService.rechercher({ utilisateurId, types: TYPES_CONNEXION, du, au }, page - 1, TAILLE_PAGE),
    ])
      .then(([r, p]) => {
        setResume(r);
        setLignes(p.contenu);
        setTotal(p.total);
        setErreur(null);
      })
      .catch((err) => {
        setResume(null);
        setLignes([]);
        setErreur(messageErreur(err, 'Les connexions de cet utilisateur sont indisponibles. Réessayez.'));
      })
      .finally(() => setChargement(false));
  }, [utilisateurId, du, au, page]);

  useEffect(() => {
    queueMicrotask(charger);
  }, [charger]);

  async function exporter() {
    setExportEnCours(true);
    try {
      const nom = resume?.utilisateurNom?.replace(/\s+/g, '-').toLowerCase() ?? 'utilisateur';
      telechargerBlob(await auditService.exporterCsv(filtres), `connexions-${nom}-${dayjs().format('YYYY-MM-DD')}.csv`);
      message.success('Export téléchargé. Il figure lui aussi dans le journal.');
    } catch (err) {
      message.error(messageErreur(err, "L'export n'a pas pu être généré. Réessayez."));
    } finally {
      setExportEnCours(false);
    }
  }

  const colonnes: ColumnsType<EvenementAudit> = [
    {
      title: 'Date et heure de connexion',
      dataIndex: 'dateEvenement',
      width: 210,
      render: (d: string) => <Text strong>{formatDateHeureSec(d)}</Text>,
    },
    {
      title: 'Mode',
      dataIndex: 'source',
      width: 180,
      render: (s: SourceAudit) => <Mode source={s} />,
    },
    {
      title: 'Événement',
      dataIndex: 'type',
      width: 200,
      render: (t: TypeEvenementAudit) => <TagType type={t} />,
    },
    {
      title: 'Reçu par le serveur',
      dataIndex: 'dateReception',
      width: 200,
      render: (d: string, e) =>
        recuEnDiffere(e.dateEvenement, d) ? (
          <Text type="secondary">{formatDateHeureSec(d)} (à la synchro)</Text>
        ) : (
          <Text type="secondary">Immédiatement</Text>
        ),
    },
    {
      title: 'Détail',
      key: 'detail',
      render: (_: unknown, e) => (
        <Text type="secondary" style={{ fontSize: 13 }}>
          {[e.detail, e.adresseIp ? `IP ${e.adresseIp}` : null].filter(Boolean).join(' · ') || '—'}
        </Text>
      ),
    },
  ];

  return (
    <Space orientation="vertical" size={16} style={{ width: '100%' }}>
      <Space wrap>
        <Select
          showSearch
          optionFilterProp="label"
          placeholder="Choisir un délégué"
          style={{ width: 280 }}
          value={utilisateurId}
          onChange={(v) => {
            setUtilisateurId(v);
            setPage(1);
          }}
          options={[
            { label: 'Délégués', options: delegues.map((u) => ({ value: u.id, label: `${u.prenom} ${u.nom}` })) },
            ...(autres.length > 0
              ? [
                  {
                    label: 'Autres utilisateurs',
                    options: autres.map((u) => ({
                      value: u.id,
                      label: `${u.prenom} ${u.nom} (${LIBELLES_ROLE[u.role] ?? u.role})`,
                    })),
                  },
                ]
              : []),
          ]}
        />
        <RangePicker
          value={periode}
          onChange={(v) => {
            setPeriode(v);
            setPage(1);
          }}
          format="DD/MM/YYYY"
          placeholder={['Du', 'Au']}
        />
        <Button icon={<ReloadOutlined />} onClick={charger} loading={chargement} disabled={!utilisateurId}>
          Actualiser
        </Button>
        <Button icon={<DownloadOutlined />} onClick={exporter} loading={exportEnCours} disabled={!utilisateurId || total === 0}>
          Exporter (CSV)
        </Button>
      </Space>

      {!utilisateurId ? (
        <Empty description="Choisissez un délégué pour voir toutes ses connexions, en ligne et hors ligne." />
      ) : (
        <>
          {erreur && <Alert type="error" showIcon title={erreur} />}
          {resume && (
            <Row gutter={[12, 12]}>
              <Col xs={12} md={6}>
                <Card size="small">
                  <Statistic title="Connexions en ligne" value={resume.connexionsEnLigne} />
                </Card>
              </Col>
              <Col xs={12} md={6}>
                <Card size="small">
                  <Statistic title="Connexions hors ligne" value={resume.connexionsHorsLigne} />
                </Card>
              </Col>
              <Col xs={12} md={6}>
                <Card size="small">
                  <Statistic title="Ouvertures sur session conservée" value={resume.reprisesSession} />
                </Card>
              </Col>
              <Col xs={12} md={6}>
                <Card size="small">
                  <Statistic title="Échecs de connexion" value={resume.echecs} />
                </Card>
              </Col>
              <Col span={24}>
                <Text type="secondary">
                  Dernière connexion : <Text strong>{formatDateHeureSec(resume.derniereConnexion)}</Text>
                  {resume.derniereConnexionHorsLigne && (
                    <> · dernière activité hors ligne : {formatDateHeureSec(resume.derniereConnexionHorsLigne)}</>
                  )}
                </Text>
              </Col>
            </Row>
          )}
          <Alert
            type="info"
            showIcon
            title="Les connexions faites sans réseau sont enregistrées sur le téléphone avec leur heure réelle, puis envoyées à la synchronisation suivante."
          />
          <Table<EvenementAudit>
            rowKey="id"
            size="small"
            columns={colonnes}
            dataSource={lignes}
            loading={chargement}
            scroll={{ x: 900 }}
            pagination={{
              current: page,
              pageSize: TAILLE_PAGE,
              total,
              showSizeChanger: false,
              showTotal: (n) => `${n} connexion(s)`,
              onChange: setPage,
            }}
            locale={{ emptyText: 'Aucune connexion sur cette période.' }}
          />
        </>
      )}
    </Space>
  );
}
