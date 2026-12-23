'use client';

import { InboxOutlined } from '@ant-design/icons';
import { PageContainer } from '@ant-design/pro-components';
import {
  Alert,
  App,
  Button,
  Descriptions,
  Form,
  Input,
  Modal,
  Progress,
  Result,
  Select,
  Space,
  Steps,
  Table,
  Tag,
  Typography,
  Upload,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { UserRole } from '@/lib/constants';
import { professionnelService, utilisateurService, zoneService } from '@/services';
import type { Centre, GesteMarketing, ProfessionnelSante, Specialite, Utilisateur, Zone } from '@/types';
import { formatJoursConsultation, formatPotentielCas } from '../utils';
import { demarrerImport, effacerJob, reprendreImport, resultatPartiel, useImportJob } from './importJobStore';
import { listerFeuillesImportables, parserFeuille } from './parseFichier';
import { transformerLignes } from './transformerLignes';
import type { LigneBrute, ProfessionnelAImporter } from './types';

const { Dragger } = Upload;
const { Text } = Typography;

const STATUT_TAG: Record<ProfessionnelAImporter['statut'], { color: string; label: string }> = {
  PRETE: { color: 'green', label: 'Prête' },
  A_VERIFIER: { color: 'orange', label: 'À vérifier' },
  DOUBLON: { color: 'red', label: 'Doublon détecté' },
};

function formatDuree(secondes: number): string {
  if (secondes < 5) return 'quelques secondes';
  if (secondes < 60) return `${secondes} s`;
  const min = Math.floor(secondes / 60);
  const rest = secondes % 60;
  return rest > 0 ? `${min} min ${rest} s` : `${min} min`;
}

export function ImportWizard() {
  const { user } = useAuth();
  const { message } = App.useApp();

  const [step, setStep] = useState(0);

  const estGestionnaire = user?.role === UserRole.ADMIN || user?.role === UserRole.MANAGER;
  const [delegues, setDelegues] = useState<Utilisateur[]>([]);
  const [delegueChoisiId, setDelegueChoisiId] = useState<string | null>(null);

  const [zones, setZones] = useState<Zone[]>([]);
  const [zoneId, setZoneId] = useState<string | null>(null);
  // Zones créées pendant ce wizard : sélectionnables même si pas (encore) couvertes par le délégué.
  const [zonesCreeesIds, setZonesCreeesIds] = useState<string[]>([]);
  const [zoneModalOpen, setZoneModalOpen] = useState(false);
  const [creationZoneEnCours, setCreationZoneEnCours] = useState(false);
  const [zoneForm] = Form.useForm<{ nom: string; region: string }>();

  // Étape 1
  const [file, setFile] = useState<File | null>(null);
  const [feuilles, setFeuilles] = useState<string[]>([]);
  const [feuilleChoisie, setFeuilleChoisie] = useState<string | null>(null);
  const [lignesBrutes, setLignesBrutes] = useState<LigneBrute[]>([]);
  const [lignesIgnorees, setLignesIgnorees] = useState(0);
  const [colonnesManquantes, setColonnesManquantes] = useState<string[]>([]);
  const [chargement, setChargement] = useState(false);

  // Étape 2
  const [lignes, setLignes] = useState<ProfessionnelAImporter[]>([]);
  const [specialitesRef, setSpecialitesRef] = useState<Specialite[]>([]);

  // Étape 4 — piloté par le store global (survit à la navigation et au rechargement de page)
  const job = useImportJob();

  useEffect(() => {
    if (estGestionnaire) {
      utilisateurService.getByRole(UserRole.DELEGUE).then(setDelegues).catch(() => {});
    }
  }, [estGestionnaire]);

  useEffect(() => {
    zoneService.getAll().then(setZones).catch(() => {});
  }, []);

  // Le fichier ne précise jamais de zone : on préremplit avec celle du délégué (self-import)
  // dès qu'elle est connue, sans écraser un choix déjà fait manuellement dans le wizard.
  useEffect(() => {
    if (!estGestionnaire && user) {
      queueMicrotask(() => {
        setZoneId((prev) => prev ?? user.zoneIds?.[0] ?? null);
      });
    }
  }, [estGestionnaire, user]);

  const delegueChoisi = delegues.find((d) => d.id === delegueChoisiId);
  const delegueId = estGestionnaire ? delegueChoisiId ?? undefined : user?.id;

  // On ne propose que les zones couvertes par le délégué concerné (plus celles créées ici),
  // pour ne pas rattacher des centres à une zone hors de son périmètre.
  const zoneIdsCouvertes = estGestionnaire ? delegueChoisi?.zoneIds ?? [] : user?.zoneIds ?? [];
  const zonesSelectionnables = zones.filter(
    (z) => zoneIdsCouvertes.includes(z.id) || zonesCreeesIds.includes(z.id),
  );

  // Trace du filtrage des zones (diagnostic) — se déclenche quand le délégué ou les zones changent.
  useEffect(() => {
    if (!estGestionnaire && !user) return;
    console.log(
      '[ImportWizard] Délégué concerné :',
      estGestionnaire ? (delegueChoisi ? `${delegueChoisi.prenom} ${delegueChoisi.nom}` : '(aucun)') : `${user?.prenom} ${user?.nom} (self-import)`,
      '· zoneIds couvertes :',
      zoneIdsCouvertes,
      '· zones proposées :',
      zonesSelectionnables.map((z) => `${z.nom} — ${z.region}`),
      '· zones créées pendant le wizard :',
      zonesCreeesIds,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [delegueChoisiId, zones, zonesCreeesIds, estGestionnaire]);

  function handleDelegueChange(id: string) {
    setDelegueChoisiId(id);
    const personne = delegues.find((d) => d.id === id);
    const zonePreselectionnee = personne?.zoneIds?.[0] ?? null;
    console.log(
      '[ImportWizard] Changement de délégué :',
      personne ? `${personne.prenom} ${personne.nom}` : id,
      '· zoneIds :',
      personne?.zoneIds ?? [],
      '· zone présélectionnée :',
      zonePreselectionnee,
    );
    setZoneId(zonePreselectionnee);
  }

  async function handleCreerZone(values: { nom: string; region: string }) {
    setCreationZoneEnCours(true);
    try {
      const zone = await zoneService.create(values);
      console.log('[ImportWizard] Zone créée pendant le wizard :', `${zone.nom} — ${zone.region}`, '· id :', zone.id, '(sélectionnée)');
      setZones((prev) => [...prev, zone]);
      setZonesCreeesIds((prev) => [...prev, zone.id]);
      setZoneId(zone.id);
      setZoneModalOpen(false);
      zoneForm.resetFields();
      message.success('Zone créée.');
    } catch (err) {
      message.error(err instanceof Error ? err.message : 'Erreur lors de la création de la zone.');
    } finally {
      setCreationZoneEnCours(false);
    }
  }

  async function handleFileSelected(f: File) {
    setFile(f);
    setChargement(true);
    try {
      const noms = await listerFeuillesImportables(f);
      if (noms.length === 0) {
        message.error("Aucune feuille exploitable trouvée dans ce fichier (en-tête JOUR/CENTRE introuvable).");
      }
      setFeuilles(noms);
      setFeuilleChoisie(noms[0] ?? null);
    } catch (err) {
      message.error(err instanceof Error ? err.message : 'Fichier illisible.');
    } finally {
      setChargement(false);
    }
    return false;
  }

  async function handleAnalyser() {
    if (!file || !feuilleChoisie) return;
    setChargement(true);
    try {
      const res = await parserFeuille(file, feuilleChoisie);
      setLignesBrutes(res.lignes);
      setLignesIgnorees(res.lignesIgnorees);
      setColonnesManquantes(res.colonnesManquantes);
      setStep(1);
    } catch (err) {
      message.error(err instanceof Error ? err.message : 'Erreur lors de la lecture du fichier.');
    } finally {
      setChargement(false);
    }
  }

  async function handleNormaliser() {
    if (!zoneId) {
      message.error('Sélectionnez ou créez une zone avant de lancer la normalisation.');
      return;
    }
    setChargement(true);
    try {
      const [centres, specialites, gestes, professionnelsExistants]: [
        Centre[],
        Specialite[],
        GesteMarketing[],
        ProfessionnelSante[],
      ] = await Promise.all([
        professionnelService.getCentres(),
        professionnelService.getSpecialites(),
        professionnelService.getGestesMarketing(),
        professionnelService.getProfessionnels(),
      ]);
      const transformees = transformerLignes(lignesBrutes, {
        zoneId,
        centres,
        specialites,
        gestes,
        professionnelsExistants,
      });
      setLignes(transformees);
      setSpecialitesRef(specialites);
      setStep(2);
    } finally {
      setChargement(false);
    }
  }

  function setActionDoublon(cle: string, action: ProfessionnelAImporter['actionDoublon']) {
    setLignes((prev) => prev.map((l) => (l.cle === cle ? { ...l, actionDoublon: action } : l)));
  }

  function handleSoumettre() {
    if (!user || !delegueId || !zoneId || lignes.length === 0) return;
    const nomDelegue = estGestionnaire && delegueChoisi ? `${delegueChoisi.prenom} ${delegueChoisi.nom}` : `${user.prenom} ${user.nom}`;
    demarrerImport(lignes, delegueId, nomDelegue, zoneId);
  }

  function handleNouvelImport() {
    effacerJob();
    setStep(0);
    setFile(null);
    setFeuilles([]);
    setFeuilleChoisie(null);
    setLignesBrutes([]);
    setLignesIgnorees(0);
    setColonnesManquantes([]);
    setLignes([]);
    setSpecialitesRef([]);
    setDelegueChoisiId(null);
    setZoneId(null);
  }

  const rapport = useMemo(() => {
    const centresACreer = new Set(lignes.filter((l) => l.centreACreer).map((l) => l.centreBrut.toUpperCase())).size;
    const specialitesInconnues = new Set(lignes.flatMap((l) => l.specialitesInconnues)).size;
    const gestesInconnus = new Set(lignes.flatMap((l) => l.gestesInconnus)).size;
    const casNonParsables = lignes.filter((l) => l.nbreDeCasBrut && !l.potentielCas).length;
    const joursNonParsables = lignes.filter((l) => l.jrsConsBrut && !l.joursConsultation).length;
    const doublons = lignes.filter((l) => l.statut === 'DOUBLON').length;
    const pretes = lignes.filter((l) => l.statut === 'PRETE').length;
    return { centresACreer, specialitesInconnues, gestesInconnus, casNonParsables, joursNonParsables, doublons, pretes };
  }, [lignes]);

  const columns: ColumnsType<ProfessionnelAImporter> = [
    { title: 'Ligne', dataIndex: 'ligneExcel', width: 70 },
    { title: 'Nom', dataIndex: 'nom' },
    {
      title: 'Centre',
      render: (_, l) => (l.centreACreer ? <Tag color="orange">{l.centreBrut} (à créer)</Tag> : l.centreBrut),
    },
    {
      title: 'Spécialités',
      render: (_, l) => (
        <Space size={4} wrap>
          {l.specialiteIds.map((id) => (
            <Tag key={id} color="green">
              {specialitesRef.find((s) => s.id === id)?.code ?? id}
            </Tag>
          ))}
          {l.specialitesInconnues.map((s) => (
            <Tag key={s} color="orange">
              {s} (?)
            </Tag>
          ))}
        </Space>
      ),
    },
    {
      title: 'Consultation',
      render: (_, l) =>
        l.joursConsultation ? (
          formatJoursConsultation(l.joursConsultation)
        ) : l.jrsConsBrut ? (
          <Text type="danger">{l.jrsConsBrut}</Text>
        ) : (
          '—'
        ),
    },
    {
      title: 'Potentiel',
      render: (_, l) =>
        l.potentielCas ? (
          formatPotentielCas(l.potentielCas)
        ) : l.nbreDeCasBrut ? (
          <Text type="danger">{l.nbreDeCasBrut}</Text>
        ) : (
          '—'
        ),
    },
    {
      title: 'Statut',
      render: (_, l) => <Tag color={STATUT_TAG[l.statut].color}>{STATUT_TAG[l.statut].label}</Tag>,
    },
    {
      title: 'Action doublon',
      render: (_, l) =>
        l.statut === 'DOUBLON' ? (
          <Select<ProfessionnelAImporter['actionDoublon']>
            size="small"
            style={{ width: 160 }}
            value={l.actionDoublon}
            onChange={(v) => setActionDoublon(l.cle, v)}
            options={[
              { value: 'IGNORER', label: 'Ignorer' },
              { value: 'REMPLACER', label: 'Remplacer' },
              { value: 'CREER_QUAND_MEME', label: 'Créer quand même' },
            ]}
          />
        ) : (
          '—'
        ),
    },
  ];

  return (
    <PageContainer title="Import de professionnels de santé" subTitle="Fichier Excel — plan de tournée">
      <Steps
        current={job ? (job.statut === 'TERMINE' ? 3 : 2) : step}
        items={[{ title: 'Fichier' }, { title: 'Normalisation' }, { title: 'Revue' }, { title: 'Soumission' }]}
        style={{ marginBottom: 32 }}
      />

      {job && job.statut === 'TERMINE' && (
        <Result
          status="success"
          title="Import terminé"
          subTitle={
            <Space orientation="vertical">
              <span>Pour {job.delegueNom}</span>
              <span>{resultatPartiel(job).creees} fiche(s) créée(s)</span>
              <span>{resultatPartiel(job).miseAJour} fiche(s) mise(s) à jour</span>
              <span>{resultatPartiel(job).centresCrees} nouveau(x) centre(s) créé(s)</span>
              <span>{resultatPartiel(job).ignorees} ligne(s) ignorée(s)</span>
              <span>{resultatPartiel(job).demandesValidation} demande(s) envoyée(s) à l&apos;administrateur</span>
            </Space>
          }
          extra={
            <Button type="primary" onClick={handleNouvelImport}>
              Nouvel import
            </Button>
          }
        />
      )}

      {job && job.statut !== 'TERMINE' && (
        <Space orientation="vertical" style={{ width: '100%' }} size="large">
          <Descriptions bordered size="small" column={2}>
            <Descriptions.Item label="Délégué">{job.delegueNom}</Descriptions.Item>
            <Descriptions.Item label="Progression">
              {job.curseur} / {job.total} lignes
            </Descriptions.Item>
          </Descriptions>

          {job.statut === 'EN_COURS' && (
            <Space orientation="vertical" style={{ width: '100%' }}>
              <Progress percent={Math.round((job.curseur / job.total) * 100)} status="active" />
              <Text type="secondary">
                {job.curseur} / {job.total} ligne{job.total > 1 ? 's' : ''} importée{job.curseur > 1 ? 's' : ''}
                {job.etaSecondes != null ? ` · encore environ ${formatDuree(job.etaSecondes)}` : ''}
                {' · '}vous pouvez quitter cette page, l&apos;import continue en arrière-plan.
              </Text>
            </Space>
          )}

          {job.statut === 'INTERROMPU' && (
            <Alert
              type="warning"
              showIcon
              message="Import interrompu"
              description={`La page a été rechargée pendant l'import : ${job.curseur} / ${job.total} lignes avaient déjà été traitées à ce moment-là. Vous pouvez reprendre à partir de là, sans dupliquer ce qui a déjà été importé.`}
              action={
                <Button size="small" type="primary" onClick={reprendreImport}>
                  Reprendre l&apos;import
                </Button>
              }
            />
          )}

          {job.statut === 'ERREUR' && (
            <Alert
              type="error"
              showIcon
              message="Erreur pendant l'import"
              description={job.erreur ?? 'Une erreur inattendue est survenue.'}
              action={
                <Button size="small" danger onClick={reprendreImport}>
                  Réessayer
                </Button>
              }
            />
          )}
        </Space>
      )}

      {!job && step === 0 && (
        <Space orientation="vertical" style={{ width: '100%' }} size="large">
          <Alert
            type="info"
            showIcon
            message="Format attendu : colonnes JOUR, CENTRE, SPECIALITE, NOM ET PRENOM, NUMERO, JRS/CONS, NBRE DE CAS, ACTION, OBSERVATION."
          />
          {estGestionnaire && (
            <Space orientation="vertical">
              <Text strong>Délégué concerné par ce fichier</Text>
              <Select
                style={{ width: 280 }}
                placeholder="Sélectionner un délégué"
                value={delegueChoisiId}
                onChange={handleDelegueChange}
                options={delegues.filter((d) => d.actif !== false).map((d) => ({ value: d.id, label: `${d.prenom} ${d.nom}` }))}
              />
            </Space>
          )}

          {(!estGestionnaire || delegueChoisiId) && (
            <Space orientation="vertical">
              <Text strong>Zone pour les nouveaux centres</Text>
              <Alert
                type="info"
                showIcon
                message="Ce type de fichier ne précise jamais la zone des centres. Sélectionnez une zone existante ou créez-en une — sans quitter cet écran — pour que les nouveaux centres y soient rattachés."
                style={{ maxWidth: 520 }}
              />
              <Space>
                <Select
                  style={{ width: 280 }}
                  placeholder="Sélectionner une zone"
                  value={zoneId}
                  onChange={(id) => {
                    const zone = zones.find((z) => z.id === id);
                    console.log('[ImportWizard] Zone choisie manuellement :', zone ? `${zone.nom} — ${zone.region}` : id);
                    setZoneId(id);
                  }}
                  showSearch
                  optionFilterProp="label"
                  options={zonesSelectionnables.map((z) => ({ value: z.id, label: `${z.nom} — ${z.region}` }))}
                />
                <Button onClick={() => setZoneModalOpen(true)}>Créer une zone</Button>
              </Space>
              {zonesSelectionnables.length === 0 && (
                <Alert
                  type="warning"
                  showIcon
                  message={
                    estGestionnaire
                      ? 'Ce délégué ne couvre aucune zone — créez une zone ou affectez-lui-en une dans Utilisateurs & Zones.'
                      : 'Aucune zone ne vous est affectée — créez une zone ou rapprochez-vous de votre manager.'
                  }
                />
              )}
              {!zoneId && <Alert type="warning" showIcon message="Aucune zone sélectionnée — l'import ne pourra pas être lancé." />}
            </Space>
          )}

          <Dragger
            accept=".xlsx,.xls"
            beforeUpload={handleFileSelected}
            showUploadList={false}
            disabled={chargement || (estGestionnaire && !delegueChoisiId) || !zoneId}>
            <p className="ant-upload-drag-icon">
              <InboxOutlined />
            </p>
            <p className="ant-upload-text">Cliquez ou déposez un fichier Excel ici</p>
            <p className="ant-upload-hint">.xlsx ou .xls</p>
          </Dragger>

          {feuilles.length > 0 && (
            <Space orientation="vertical">
              <Text strong>Feuille à importer</Text>
              <Select
                style={{ width: 280 }}
                value={feuilleChoisie}
                onChange={setFeuilleChoisie}
                options={feuilles.map((f) => ({ value: f, label: f }))}
              />
              <Button type="primary" loading={chargement} onClick={handleAnalyser}>
                Analyser le fichier
              </Button>
            </Space>
          )}
        </Space>
      )}

      {!job && step === 1 && (
        <Space orientation="vertical" style={{ width: '100%' }} size="large">
          <Descriptions bordered size="small" column={2}>
            <Descriptions.Item label="Lignes lues">{lignesBrutes.length}</Descriptions.Item>
            <Descriptions.Item label="Lignes ignorées (sections parasites)">{lignesIgnorees}</Descriptions.Item>
          </Descriptions>
          {colonnesManquantes.length > 0 && (
            <Alert
              type="warning"
              showIcon
              message={`Colonnes non détectées : ${colonnesManquantes.join(', ')}`}
              description="Vérifiez les en-têtes du fichier — ces champs resteront vides."
            />
          )}
          <Button type="primary" loading={chargement} onClick={handleNormaliser}>
            Lancer la normalisation
          </Button>
        </Space>
      )}

      {!job && step === 2 && (
        <Space orientation="vertical" style={{ width: '100%' }} size="large">
          <Descriptions bordered size="small" column={4}>
            <Descriptions.Item label="Prêtes">{rapport.pretes}</Descriptions.Item>
            <Descriptions.Item label="Doublons">{rapport.doublons}</Descriptions.Item>
            <Descriptions.Item label="Centres à créer">{rapport.centresACreer}</Descriptions.Item>
            <Descriptions.Item label="Spécialités inconnues">{rapport.specialitesInconnues}</Descriptions.Item>
            <Descriptions.Item label="Actions marketing inconnues">{rapport.gestesInconnus}</Descriptions.Item>
            <Descriptions.Item label="Potentiel non reconnu">{rapport.casNonParsables}</Descriptions.Item>
            <Descriptions.Item label="Jours non reconnus">{rapport.joursNonParsables}</Descriptions.Item>
            <Descriptions.Item label="Total lignes">{lignes.length}</Descriptions.Item>
          </Descriptions>

          <Table<ProfessionnelAImporter>
            rowKey="cle"
            columns={columns}
            dataSource={lignes}
            size="small"
            pagination={{ defaultPageSize: 10 }}
            scroll={{ x: true }}
          />

          <Button type="primary" onClick={handleSoumettre} disabled={lignes.length === 0}>
            Soumettre l&apos;import
          </Button>
        </Space>
      )}

      <Modal
        open={zoneModalOpen}
        title="Créer une nouvelle zone"
        onCancel={() => setZoneModalOpen(false)}
        onOk={() => zoneForm.submit()}
        confirmLoading={creationZoneEnCours}
        okText="Créer"
        cancelText="Annuler"
        destroyOnClose>
        <Form form={zoneForm} layout="vertical" onFinish={handleCreerZone}>
          <Form.Item name="nom" label="Nom de la zone" rules={[{ required: true, message: 'Obligatoire.' }]}>
            <Input placeholder="Ex. Abidjan Nord" />
          </Form.Item>
          <Form.Item name="region" label="Région" rules={[{ required: true, message: 'Obligatoire.' }]}>
            <Input placeholder="Ex. Abidjan" />
          </Form.Item>
        </Form>
      </Modal>
    </PageContainer>
  );
}
