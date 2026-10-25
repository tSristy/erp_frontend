"use client";

import React from "react";
import ModuleSidebar from "@/components/layout/ModuleSidebar";

export default function AssetManagementLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex h-screen bg-bg-surface">
      <ModuleSidebar
        moduleRoute="asset-management"
        title="Fixed Assets"
        headerIcon="Landmark"
      />
      <main className="flex-1 overflow-auto">{children}</main>
    </div>
  );
}
