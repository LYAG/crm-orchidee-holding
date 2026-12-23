'use client';

import { LoginOutlined, ProfileOutlined } from '@ant-design/icons';
import { PageContainer } from '@ant-design/pro-components';
import { Tabs } from 'antd';
import { useState } from 'react';
import { ConnexionsDelegue } from './ConnexionsDelegue';
import { JournalAuditTable } from './JournalAuditTable';

/** Paramètres > Journal d'audit : exports de données et connexions, en ligne comme hors ligne. */
export function JournalAuditPage() {
  const [onglet, setOnglet] = useState('journal');

  return (
    <PageContainer
      title="Journal d'audit"
      subTitle="Qui a exporté quelles données, et quand chaque utilisateur s'est connecté"
    >
      <Tabs
        activeKey={onglet}
        onChange={setOnglet}
        destroyOnHidden
        items={[
          { key: 'journal', icon: <ProfileOutlined />, label: 'Journal', children: <JournalAuditTable /> },
          {
            key: 'connexions',
            icon: <LoginOutlined />,
            label: "Connexions d'un délégué",
            children: <ConnexionsDelegue />,
          },
        ]}
      />
    </PageContainer>
  );
}
