'use client';

import { PrinterOutlined, TrophyOutlined } from '@ant-design/icons';
import { Alert, Button, Col, DatePicker, Progress, Row, Skeleton, Typography } from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import 'dayjs/locale/fr';
import { useEffect, useState } from 'react';
import { construireTableauHtml, imprimerRapport } from '@/lib/impression';
import { reportingService } from '@/services';
import type { ProgressionConversion } from '@/types';

dayjs.locale('fr');

const { Text } = Typography;

function couleurJauge(pourcent: number): string {
  if (pourcent >= 100) return '#0F6E52';
  if (pourcent >= 50) return '#1F5FA8';
  return '#A84A00';
}

// Rapport imprimable dans un onglet à part (pas dans la mise en page de l'app, sidebar/header
// compris) : évite de devoir masquer tout le chrome applicatif via des règles @media print
// globales, fragiles et couplées à la structure d'AppLayout. Le navigateur fournit déjà
// l'impression physique ET l'export PDF via "Enregistrer en PDF" dans son dialogue d'impression —
// pas besoin d'une librairie PDF dédiée pour ça. En-tête/pied de page communs à toute
// l'application, voir src/lib/impression.ts.
function construireCorpsImpression(periode: Dayjs, progression: ProgressionConversion[], objectif: number): string {
  const atteints = progression.filter((p) => objectif > 0 && p.nbConversions >= objectif);
  const nonAtteints = progression.filter((p) => objectif === 0 || p.nbConversions < objectif);

  const entetes = ['Délégué', 'Conversions', 'Objectif', '%'];
  const lignes = (source: ProgressionConversion[]) =>
    source.map((p) => {
      const pourcent = objectif > 0 ? Math.round((p.nbConversions / objectif) * 100) : 0;
      return [p.nomDelegue, p.nbConversions, objectif || '—', objectif > 0 ? pourcent + ' %' : '—'];
    });

  const tableau = (titre: string, couleur: string, source: ProgressionConversion[]) => `
    <h2 style="color:${couleur}; font-size:15px; margin:24px 0 8px;">${titre} (${source.length})</h2>
    ${construireTableauHtml(entetes, lignes(source))}
  `;

  return `
    <h1 style="font-size:18px; margin:0;">Objectifs de conversion T1 → ST</h1>
    <p style="color:#5A746D; font-size:13px; margin:4px 0 0;">
      Période : ${periode.format('MMMM YYYY')} · Objectif du mois : ${objectif || 'non défini'}
      · Généré le ${dayjs().format('DD/MM/YYYY à HH:mm')}
    </p>
    ${tableau('Objectif atteint', '#0F6E52', atteints)}
    ${tableau('Objectif non atteint', '#A84A00', nonAtteints)}
  `;
}

export function ConversionsTab() {
  const [periode, setPeriode] = useState<Dayjs>(dayjs());
  const [progression, setProgression] = useState<ProgressionConversion[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    reportingService
      .getProgressionConversions(periode.year(), periode.month() + 1)
      .then(setProgression)
      .catch(() => setProgression([]))
      .finally(() => setLoading(false));
  }, [periode]);

  const objectif = progression[0]?.objectif ?? 0;

  function handleImprimer() {
    imprimerRapport(
      `Objectifs de conversion — ${periode.format('MMMM YYYY')}`,
      construireCorpsImpression(periode, progression, objectif),
      {
        ecran: 'Reporting équipe — Objectifs de conversion',
        filtres: `Mois : ${periode.format('MMMM YYYY')}`,
        nbLignes: progression.length,
      },
    );
  }

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, gap: 12 }}>
        <Text type="secondary" style={{ fontSize: 13 }}>
          Conversions T1 → ST réalisées par chaque délégué, comparées à l&apos;objectif du mois fixé dans Paramètres.
        </Text>
        <div style={{ display: 'flex', gap: 8 }}>
          <Button icon={<PrinterOutlined />} onClick={handleImprimer} disabled={progression.length === 0}>
            Imprimer / PDF
          </Button>
          <DatePicker
            picker="month"
            value={periode}
            onChange={(v) => v && setPeriode(v)}
            allowClear={false}
            format="MMMM YYYY"
          />
        </div>
      </div>

      {!loading && objectif === 0 && (
        <Alert
          type="warning"
          showIcon
          message="Aucun objectif de conversion n'est fixé pour ce mois."
          description="Un administrateur peut en définir un dans Paramètres → Objectifs de conversion."
          style={{ marginBottom: 16 }}
        />
      )}

      {loading ? (
        <Skeleton active paragraph={{ rows: 4 }} />
      ) : progression.length === 0 ? (
        <Text type="secondary">Aucun délégué à afficher.</Text>
      ) : (
        <Row gutter={[16, 16]}>
          {progression.map((p) => {
            const pourcent = objectif > 0 ? Math.round((p.nbConversions / objectif) * 100) : 0;
            return (
              <Col xs={24} sm={12} md={8} lg={6} key={p.delegueId}>
                <div
                  style={{
                    background: '#fff',
                    borderRadius: 12,
                    border: '1px solid #E3EAE7',
                    padding: '20px 16px',
                    textAlign: 'center',
                    boxShadow: '0 1px 4px rgba(0,0,0,0.05)',
                  }}
                >
                  <Progress
                    type="dashboard"
                    percent={Math.min(100, pourcent)}
                    strokeColor={couleurJauge(pourcent)}
                    format={() => (
                      <span style={{ fontSize: 20, fontWeight: 700, color: '#123832' }}>
                        {p.nbConversions}
                        <span style={{ fontSize: 12, fontWeight: 500, color: '#627A74' }}>/{objectif || '—'}</span>
                      </span>
                    )}
                  />
                  <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                    <TrophyOutlined style={{ color: '#627A74', fontSize: 12 }} />
                    <Text strong style={{ fontSize: 13, color: '#123832' }}>
                      {p.nomDelegue}
                    </Text>
                  </div>
                </div>
              </Col>
            );
          })}
        </Row>
      )}
    </div>
  );
}
