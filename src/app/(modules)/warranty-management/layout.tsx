"use client";

import React from "react";
import ModuleSidebar from "@/components/layout/ModuleSidebar";

export default function WarrantyManagementLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex h-screen bg-bg-surface">
      <ModuleSidebar
        moduleRoute="warranty-management"
        title="Warranty Mgt"
        headerIcon="ShieldCheck"
      />
      <main className="flex-1 overflow-auto">{children}</main>
    </div>
  );
}
