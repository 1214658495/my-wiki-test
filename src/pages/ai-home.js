import React from 'react';
import Layout from '@theme/Layout';
import AIHomePanel from '@site/src/components/AIHomePanel';

export default function AIHomePage() {
  return (
    <Layout title="Wiki AI" description="SENSING Wiki AI Assistant" noFooter>
      <main
        style={{
          minHeight: 'calc(100vh - var(--ifm-navbar-height))',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1.5rem 1rem',
          background: 'var(--ifm-background-color)',
        }}
      >
        <section style={{ width: '100%', maxWidth: 960 }}>
          <AIHomePanel />
        </section>
      </main>
    </Layout>
  );
}
