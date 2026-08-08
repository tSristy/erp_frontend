"use client";
import React from 'react';
import ModuleSidebar from '@/components/layout/ModuleSidebar';

export default function WorkflowLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-screen bg-bg-surface">
      <ModuleSidebar moduleRoute="workflow" title="Workflow" headerIcon="Workflow" />
      <main className="flex-1 overflow-auto">{children}</main>
    </div>
  );
}
