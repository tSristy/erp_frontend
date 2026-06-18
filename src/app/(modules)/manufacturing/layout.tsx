"use client";
import React from 'react';
import ModuleSidebar from '@/components/layout/ModuleSidebar';

export default function ManufacturingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-screen bg-bg-surface">
      <ModuleSidebar moduleRoute="manufacturing" title="Manufacturing" headerIcon="Factory" />
      <main className="flex-1 overflow-auto">{children}</main>
    </div>
  );
}
