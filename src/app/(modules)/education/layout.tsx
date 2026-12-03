"use client";

import React from "react";
import ModuleSidebar from "@/components/layout/ModuleSidebar";
import { EducationProfileProvider } from "@/context/EducationProfileContext";

export default function EducationLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <EducationProfileProvider>
      <div className="flex h-screen bg-bg-surface">
        <ModuleSidebar
          moduleRoute="education"
          title="Education"
          headerIcon="GraduationCap"
        />
        <main className="flex-1 overflow-auto">{children}</main>
      </div>
    </EducationProfileProvider>
  );
}
