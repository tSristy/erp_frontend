"use client";
import React from 'react';
import ModuleSidebar from '@/components/layout/ModuleSidebar';

export default function FinanceLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-screen bg-bg-surface">
      <ModuleSidebar moduleRoute="finance" title="Finance" headerIcon="CreditCard" />
      <main className="flex-1 overflow-auto">{children}</main>
    </div>
  );
}
