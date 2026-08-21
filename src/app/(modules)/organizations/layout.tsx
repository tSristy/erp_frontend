"use client";
import React from 'react';
import ModuleSidebar from '@/components/layout/ModuleSidebar';

export default function OrganizationsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-screen bg-bg-surface">
      <ModuleSidebar moduleRoute="organizations" title="Organizations" headerIcon="Building2" />
      <main className="flex-1 overflow-auto">{children}</main>
    </div>
  );
}
