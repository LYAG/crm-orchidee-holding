'use client';

import { EditOutlined, ExperimentOutlined } from '@ant-design/icons';
import { App, Button, Empty, Select, Space, Tag, Typography } from 'antd';
import { useEffect, useState } from 'react';
import { produitService, professionnelService } from '@/services';
import type { ProduitPharmaceutique, ProfessionnelSante } from '@/types';

const { Text } = Typography;

interface Props {
  professionnel: ProfessionnelSante;
  onSaved: (updated: ProfessionnelSante) => void;
}

function libelleProduit(p: ProduitPharmaceutique): string {
  const details = [p.dci, p.forme].filter(Boolean).join(' — ');
  return details ? `${p.nom} (${details})` : p.nom;
}

/** Produits pharmaceutiques de l'entreprise prescrits par ce professionnel (sélection multiple). */
export function ProduitsTab({ professionnel, onSaved }: Props) {
  const { message } = App.useApp();
  const [produits, setProduits] = useState<ProduitPharmaceutique[]>([]);
  const [chargement, setChargement] = useState(true);
  const [editing, setEditing] = useState(false);
  const [selection, setSelection] = useState<string[]>(professionnel.produitIds ?? []);
  const [saving, setSaving] = useState(false);

  const associes = professionnel.produitIds ?? [];

  useEffect(() => {
    produitService
      .getAll()
      .then(setProduits)
      .catch(() => message.error('Impossible de charger la liste des produits.'))
      .finally(() => setChargement(false));
  }, [message]);

  // Un produit désactivé reste proposé s'il est déjà associé, pour pouvoir le garder ou le retirer.
  const options = produits
    .filter((p) => p.actif || associes.includes(p.id))
    .map((p) => ({ value: p.id, label: p.actif ? libelleProduit(p) : `${libelleProduit(p)} — inactif` }));

  const produitsAssocies = associes
    .map((id) => produits.find((p) => p.id === id))
    .filter((p): p is ProduitPharmaceutique => !!p)
    .sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));

  async function handleSave() {
    setSaving(true);
    try {
      const updated = await professionnelService.updateProduits(professionnel.id, selection);
      message.success('Produits prescrits mis à jour.');
      onSaved(updated);
      setEditing(false);
    } catch (err) {
      message.error(err instanceof Error ? err.message : 'Erreur lors de la sauvegarde.');
    } finally {
      setSaving(false);
    }
  }

  if (editing) {
    return (
      <Space orientation="vertical" style={{ width: '100%' }} size="middle">
        <Text type="secondary">Sélectionnez les produits de l&apos;entreprise que ce professionnel prescrit.</Text>
        <Select
          mode="multiple"
          allowClear
          style={{ width: '100%' }}
          placeholder="Choisir un ou plusieurs produits"
          value={selection}
          onChange={setSelection}
          options={options}
          optionFilterProp="label"
          loading={chargement}
          notFoundContent={chargement ? 'Chargement…' : 'Aucun produit dans le référentiel'}
        />
        <Space>
          <Button type="primary" loading={saving} onClick={handleSave}>
            Enregistrer
          </Button>
          <Button
            onClick={() => {
              setSelection(associes);
              setEditing(false);
            }}
          >
            Annuler
          </Button>
        </Space>
      </Space>
    );
  }

  return (
    <Space orientation="vertical" style={{ width: '100%' }} size="middle">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text strong>
          <ExperimentOutlined /> Produits prescrits ({associes.length})
        </Text>
        <Button
          icon={<EditOutlined />}
          onClick={() => {
            setSelection(associes);
            setEditing(true);
          }}
          disabled={chargement}
        >
          Modifier
        </Button>
      </div>
      {produitsAssocies.length === 0 ? (
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description={chargement ? 'Chargement…' : 'Aucun produit renseigné pour ce professionnel.'}
        />
      ) : (
        <Space size={[6, 6]} wrap>
          {produitsAssocies.map((p) => (
            <Tag key={p.id} color={p.actif ? 'green' : 'default'} style={{ borderRadius: 6, padding: '2px 8px' }}>
              {p.nom}
              {p.forme ? <Text type="secondary" style={{ fontSize: 12 }}> · {p.forme}</Text> : null}
              {!p.actif ? ' (inactif)' : ''}
            </Tag>
          ))}
        </Space>
      )}
    </Space>
  );
}
