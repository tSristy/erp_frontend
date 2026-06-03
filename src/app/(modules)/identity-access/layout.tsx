"use client";
import React from 'react';
import ModuleSidebar from '@/components/layout/ModuleSidebar';

export default function IamLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-screen bg-bg-surface">
      <ModuleSidebar moduleRoute="identity-access" title="I A M" headerIcon="ShieldCheck" />
      <main className="flex-1 overflow-auto">{children}</main>
    </div>
  );
}
