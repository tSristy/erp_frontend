"use client";
import React from 'react';
import ModuleSidebar from '@/components/layout/ModuleSidebar';

export default function ServiceCrmLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-screen bg-bg-surface">
      <ModuleSidebar moduleRoute="service-crm" title="Service CRM" headerIcon="Headset" />
      <main className="flex-1 overflow-auto">{children}</main>
    </div>
  );
}
