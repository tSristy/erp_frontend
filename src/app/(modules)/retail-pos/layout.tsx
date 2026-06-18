"use client";
import React from 'react';
import ModuleSidebar from '@/components/layout/ModuleSidebar';

export default function RetailPosLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-screen bg-bg-surface">
      <ModuleSidebar moduleRoute="retail-pos" title="Retail POS" headerIcon="Store" />
      <main className="flex-1 overflow-auto">{children}</main>
    </div>
  );
}
