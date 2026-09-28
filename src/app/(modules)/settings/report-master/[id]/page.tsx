"use client";

import React, { useEffect, useState } from "react";
import { getReportMasterById } from "@/services/report-engine/report-master-service";
import ReportMasterForm from "@/components/forms/report-engine/ReportMasterForm";
import { ReportMasterFormData } from "@/types/report-engine/report-master";

export default function EditReportMasterPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = React.use(params);
  const [data, setData] = useState<ReportMasterFormData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getReportMasterById(resolvedParams.id)
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [resolvedParams.id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 p-8">
        <div className="mx-auto max-w-5xl flex justify-center py-20">
          <div className="w-8 h-8 border-4 border-slate-200 border-t-accent-blue rounded-full animate-spin"></div>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-slate-50 p-8">
        <div className="mx-auto max-w-5xl p-6 bg-red-50 text-red-600 rounded-xl border border-red-200">
          {error || "Report not found"}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-8 font-sans">
      <div className="mx-auto max-w-5xl">
        <ReportMasterForm initialData={data} id={resolvedParams.id} />
      </div>
    </div>
  );
}
