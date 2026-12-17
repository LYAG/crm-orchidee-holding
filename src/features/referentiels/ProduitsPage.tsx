'use client';

import { DeleteOutlined, EditOutlined, PlusOutlined, SafetyCertificateOutlined } from '@ant-design/icons';
import {
  ModalForm,
  PageContainer,
  ProFormSwitch,
  ProFormText,
  ProFormTextArea,
  ProTable,
} from '@ant-design/pro-components';
import type { ActionType, ProColumns } from '@ant-design/pro-components';
import { App, Button, Tag, Tooltip, Typography } from 'antd';
import { useRef, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { UserRole } from '@/lib/constants';
import { produitService } from '@/services';
import type { ProduitPharmaceutique } from '@/types';

const { Text } = Typography;

interface ProduitFormValues {
  nom: string;
  dci?: string;
  forme?: string;
  description?: string;
  actif: boolean;
}

function contient(valeur: string | undefined, recherche: unknown): boolean {
  if (!recherche) return true;
  return (valeur ?? '').toLowerCase().includes(String(recherche).toLowerCase());
}

export function ProduitsPage() {
  const { user } = useAuth();
  const { message, modal } = App.useApp();
  const actionRef = useRef<ActionType | undefined>(undefined);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ProduitPharmaceutique | null>(null);

  const isAdmin = user?.role === UserRole.ADMIN;

  async function handleFinish(values: ProduitFormValues): Promise<boolean> {
    try {
      if (editing) {
        await produitService.update(editing.id, values);
        message.success('Produit mis à jour.');
      } else {
        await produitService.create(values);
        message.success('Produit créé.');
      }
      actionRef.current?.reload();
      return true;
    } catch (err) {
      message.error(err instanceof Error ? err.message : 'Erreur lors de la sauvegarde.');
      return false;
    }
  }

  function confirmDelete(produit: ProduitPharmaceutique) {
    if (produit.nombreProfessionnels > 0) {
      message.error(
        `Impossible de supprimer « ${produit.nom} » : ${produit.nombreProfessionnels} professionnel(s) de santé le prescrivent. Désactivez-le plutôt.`,
      );
      return;
    }
    modal.confirm({
      title: 'Supprimer ce produit ?',
      content: `« ${produit.nom} » sera définitivement supprimé du référentiel.`,
      okText: 'Supprimer',
      okButtonProps: { danger: true },
      cancelText: 'Annuler',
      onOk: async () => {
        try {
          await produitService.delete(produit.id);
          message.success('Produit supprimé.');
          actionRef.current?.reload();
        } catch (err) {
          message.error(err instanceof Error ? err.message : 'Erreur lors de la suppression.');
        }
      },
    });
  }

  const columns: ProColumns<ProduitPharmaceutique>[] = [
    {
      title: 'Produit',
      dataIndex: 'nom',
      render: (_, p) => <Text strong>{p.nom}</Text>,
    },
    { title: 'DCI', dataIndex: 'dci', render: (_, p) => p.dci ?? '—' },
    { title: 'Forme / dosage', dataIndex: 'forme', search: false, render: (_, p) => p.forme ?? '—' },
    {
      title: 'Description',
      dataIndex: 'description',
      search: false,
      ellipsis: true,
      render: (_, p) => p.description ?? '—',
    },
    {
      title: 'Prescripteurs',
      dataIndex: 'nombreProfessionnels',
      search: false,
      tooltip: 'Professionnels de santé qui prescrivent ce produit',
      render: (_, p) => p.nombreProfessionnels,
    },
    {
      title: 'Actif',
      dataIndex: 'actif',
      search: false,
      render: (_, p) => (
        <Tag color={p.actif ? 'success' : 'default'} style={{ borderRadius: 6 }}>
          {p.actif ? 'Actif' : 'Inactif'}
        </Tag>
      ),
    },
    {
      title: 'Actions',
      valueType: 'option',
      hideInTable: !isAdmin,
      render: (_, produit) => [
        <Tooltip key="edit" title="Modifier">
          <EditOutlined
            style={{ color: '#0F6E52' }}
            onClick={() => {
              setEditing(produit);
              setModalOpen(true);
            }}
          />
        </Tooltip>,
        <Tooltip key="del" title="Supprimer">
          <DeleteOutlined style={{ color: '#C0392B' }} onClick={() => confirmDelete(produit)} />
        </Tooltip>,
      ],
    },
  ];

  return (
    <PageContainer
      title="Produits pharmaceutiques"
      subTitle="Liste des produits de l'entreprise"
      tags={
        <Tag icon={<SafetyCertificateOutlined />} style={{ background: '#F1ECF8', color: '#6B3FA0', border: 'none', borderRadius: 6 }}>
          Administration
        </Tag>
      }
    >
      <ProTable<ProduitPharmaceutique>
        actionRef={actionRef}
        rowKey="id"
        columns={columns}
        request={async (params) => {
          const data = (await produitService.getAll()).filter(
            (p) => contient(p.nom, params.nom) && contient(p.dci, params.dci),
          );
          return { data, success: true, total: data.length };
        }}
        search={{ labelWidth: 'auto' }}
        pagination={{ defaultPageSize: 10 }}
        toolBarRender={() =>
          isAdmin
            ? [
                <Button
                  key="create"
                  type="primary"
                  icon={<PlusOutlined />}
                  onClick={() => {
                    setEditing(null);
                    setModalOpen(true);
                  }}
                >
                  Nouveau produit
                </Button>,
              ]
            : []
        }
      />

      <ModalForm<ProduitFormValues>
        title={editing ? 'Modifier le produit' : 'Nouveau produit'}
        open={modalOpen}
        onOpenChange={(open) => {
          setModalOpen(open);
          if (!open) setEditing(null);
        }}
        initialValues={
          editing
            ? { nom: editing.nom, dci: editing.dci, forme: editing.forme, description: editing.description, actif: editing.actif }
            : { actif: true }
        }
        onFinish={handleFinish}
        modalProps={{ destroyOnHidden: true }}
        submitter={{ searchConfig: { submitText: editing ? 'Enregistrer' : 'Créer' } }}
      >
        <ProFormText
          name="nom"
          label="Nom commercial"
          rules={[
            { required: true, whitespace: true, message: 'Le nom du produit est obligatoire.' },
            { max: 255, message: '255 caractères maximum.' },
          ]}
        />
        <ProFormText
          name="dci"
          label="DCI (molécule)"
          rules={[{ max: 255, message: '255 caractères maximum.' }]}
        />
        <ProFormText
          name="forme"
          label="Forme et dosage"
          placeholder="ex. Comprimé 500 mg"
          rules={[{ max: 100, message: '100 caractères maximum.' }]}
        />
        <ProFormTextArea name="description" label="Description" fieldProps={{ rows: 3 }} />
        <ProFormSwitch
          name="actif"
          label="Actif"
          tooltip="Un produit inactif reste sur les fiches existantes mais ne peut plus être ajouté à un professionnel."
        />
      </ModalForm>
    </PageContainer>
  );
}
