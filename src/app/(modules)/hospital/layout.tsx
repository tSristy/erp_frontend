"use client";

import React from "react";
import ModuleSidebar from "@/components/layout/ModuleSidebar";

export default function HospitalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex h-screen bg-bg-surface">
      <ModuleSidebar
        moduleRoute="hospital"
        title="Hospital"
        headerIcon="Stethoscope"
      />
      <main className="flex-1 overflow-auto">{children}</main>
    </div>
  );
}
