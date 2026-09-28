"use client";

import React from "react";
import ReportMasterForm from "@/components/forms/report-engine/ReportMasterForm";

export default function NewReportMasterPage() {
  return (
    <div className="min-h-screen bg-slate-50 p-8 font-sans">
      <div className="mx-auto max-w-5xl">
        <ReportMasterForm />
      </div>
    </div>
  );
}
