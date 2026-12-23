'use client';

import { DownloadOutlined, ReloadOutlined } from '@ant-design/icons';
import { Alert, App, Button, DatePicker, Input, Select, Space, Table, Tag, Tooltip, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import type { Dayjs } from 'dayjs';
import { useCallback, useEffect, useState } from 'react';
import { auditService } from '@/services';
import type { EvenementAudit, FiltresAudit, SourceAudit, TypeEvenementAudit } from '@/types/audit';
import {
  LIBELLES_ROLE,
  LIBELLES_SOURCE,
  LIBELLES_TYPE,
  TagSource,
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
const TAILLE_PAGE = 25;

/** Tous les événements du journal, filtrables, avec export CSV (lui-même tracé). */
export function JournalAuditTable() {
  const { message } = App.useApp();
  const utilisateurs = useUtilisateursVisibles();
  const [utilisateurId, setUtilisateurId] = useState<string>();
  const [types, setTypes] = useState<TypeEvenementAudit[]>([]);
  const [sources, setSources] = useState<SourceAudit[]>([]);
  const [periode, setPeriode] = useState<[Dayjs | null, Dayjs | null] | null>(null);
  const [recherche, setRecherche] = useState('');
  const [page, setPage] = useState(1);

  const [lignes, setLignes] = useState<EvenementAudit[]>([]);
  const [total, setTotal] = useState(0);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);
  const [exportEnCours, setExportEnCours] = useState(false);

  const filtres: FiltresAudit = {
    utilisateurId,
    types,
    sources,
    recherche: recherche || undefined,
    ...periodeVersFiltres(periode),
  };
  const cleFiltres = JSON.stringify(filtres);

  const charger = useCallback(() => {
    setChargement(true);
    auditService
      .rechercher(JSON.parse(cleFiltres) as FiltresAudit, page - 1, TAILLE_PAGE)
      .then((r) => {
        setLignes(r.contenu);
        setTotal(r.total);
        setErreur(null);
      })
      .catch((err) => setErreur(messageErreur(err, "Le journal d'audit est indisponible. Réessayez dans un instant.")))
      .finally(() => setChargement(false));
  }, [cleFiltres, page]);

  useEffect(() => {
    queueMicrotask(charger);
  }, [charger]);

  /** Tout changement de filtre repart de la première page. */
  function filtrer<T>(maj: (v: T) => void) {
    return (v: T) => {
      maj(v);
      setPage(1);
    };
  }

  async function exporter() {
    setExportEnCours(true);
    try {
      telechargerBlob(await auditService.exporterCsv(filtres), `journal-audit-${new Date().toISOString().slice(0, 10)}.csv`);
      message.success('Export téléchargé. Il figure désormais lui aussi dans le journal.');
      charger();
    } catch (err) {
      message.error(messageErreur(err, "L'export n'a pas pu être généré. Réessayez."));
    } finally {
      setExportEnCours(false);
    }
  }

  const colonnes: ColumnsType<EvenementAudit> = [
    {
      title: 'Date et heure',
      dataIndex: 'dateEvenement',
      width: 190,
      render: (_: string, e) => (
        <Space orientation="vertical" size={0}>
          <Text>{formatDateHeureSec(e.dateEvenement)}</Text>
          {recuEnDiffere(e.dateEvenement, e.dateReception) && (
            <Text type="secondary" style={{ fontSize: 12 }}>
              reçu le {formatDateHeureSec(e.dateReception)}
            </Text>
          )}
        </Space>
      ),
    },
    {
      title: 'Événement',
      dataIndex: 'type',
      width: 190,
      render: (t: TypeEvenementAudit) => <TagType type={t} />,
    },
    {
      title: 'Utilisateur',
      key: 'utilisateur',
      width: 230,
      render: (_: unknown, e) => (
        <Space orientation="vertical" size={0}>
          <Text strong>{e.utilisateurNom ?? 'Compte inconnu'}</Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {[e.utilisateurEmail, e.role ? LIBELLES_ROLE[e.role] : null].filter(Boolean).join(' · ')}
          </Text>
        </Space>
      ),
    },
    {
      title: 'Source',
      dataIndex: 'source',
      width: 160,
      render: (s: SourceAudit) => <TagSource source={s} />,
    },
    {
      title: 'Détail',
      key: 'detail',
      render: (_: unknown, e) =>
        e.type === 'EXPORT' ? (
          <Space orientation="vertical" size={2}>
            <Space size={6} wrap>
              <Text strong>{e.ecran}</Text>
              {e.format && <Tag>{e.format}</Tag>}
              {e.nbLignes !== null && <Text type="secondary">{e.nbLignes} ligne(s)</Text>}
            </Space>
            <Text type="secondary" style={{ fontSize: 12 }}>
              {e.filtres ? `Filtres : ${e.filtres}` : 'Aucun filtre'}
            </Text>
          </Space>
        ) : (
          <Text style={{ fontSize: 13 }}>{e.detail ?? '—'}</Text>
        ),
    },
    {
      title: 'Adresse IP',
      dataIndex: 'adresseIp',
      width: 150,
      render: (ip: string | null, e) => (
        <Tooltip title={e.userAgent ?? undefined}>
          <Text style={{ fontSize: 13 }}>{ip ?? '—'}</Text>
        </Tooltip>
      ),
    },
  ];

  return (
    <Space orientation="vertical" size={12} style={{ width: '100%' }}>
      <Space wrap>
        <Select
          allowClear
          showSearch
          optionFilterProp="label"
          placeholder="Utilisateur"
          style={{ width: 230 }}
          value={utilisateurId}
          onChange={filtrer(setUtilisateurId)}
          options={utilisateurs.map((u) => ({
            value: u.id,
            label: `${u.prenom} ${u.nom} (${LIBELLES_ROLE[u.role] ?? u.role})`,
          }))}
        />
        <Select
          mode="multiple"
          allowClear
          placeholder="Événement"
          style={{ minWidth: 200 }}
          value={types}
          onChange={filtrer(setTypes)}
          options={(Object.keys(LIBELLES_TYPE) as TypeEvenementAudit[]).map((t) => ({ value: t, label: LIBELLES_TYPE[t] }))}
        />
        <Select
          mode="multiple"
          allowClear
          placeholder="Source"
          style={{ minWidth: 180 }}
          value={sources}
          onChange={filtrer(setSources)}
          options={(Object.keys(LIBELLES_SOURCE) as SourceAudit[]).map((s) => ({ value: s, label: LIBELLES_SOURCE[s] }))}
        />
        <RangePicker value={periode} onChange={filtrer(setPeriode)} format="DD/MM/YYYY" placeholder={['Du', 'Au']} />
        <Input.Search
          allowClear
          placeholder="Nom, email ou écran exporté"
          style={{ width: 240 }}
          onSearch={filtrer(setRecherche)}
        />
        <Button icon={<ReloadOutlined />} onClick={charger} loading={chargement}>
          Actualiser
        </Button>
        <Button icon={<DownloadOutlined />} onClick={exporter} loading={exportEnCours} disabled={total === 0}>
          Exporter (CSV)
        </Button>
      </Space>
      {erreur && <Alert type="error" showIcon title={erreur} />}
      <Table<EvenementAudit>
        rowKey="id"
        size="small"
        columns={colonnes}
        dataSource={lignes}
        loading={chargement}
        scroll={{ x: 1100 }}
        pagination={{
          current: page,
          pageSize: TAILLE_PAGE,
          total,
          showSizeChanger: false,
          showTotal: (n) => `${n} événement(s)`,
          onChange: setPage,
        }}
        locale={{ emptyText: 'Aucun événement pour ces filtres.' }}
      />
    </Space>
  );
}
