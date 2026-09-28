import React from "react";
import ReportViewer from "@/components/reports/ReportViewer";
import { FileText } from "lucide-react";

export default function UniversalReportViewerPage({
  searchParams,
}: {
  searchParams: Promise<{ reportCode?: string; reportName?: string }>;
}) {
  const resolvedSearchParams = React.use(searchParams);
  const { reportCode, reportName } = resolvedSearchParams;

  return (
    <div className="min-h-screen bg-slate-50 p-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Report Engine Viewer</h1>
          <p className="mt-1 text-sm font-medium text-slate-500">
            Dynamically generating {reportName || reportCode || "reports"} from the Universal Report Engine.
          </p>
        </div>

        {!reportCode ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-100 bg-white py-24 shadow-sm">
            <FileText size={48} className="mb-4 text-slate-200" strokeWidth={1} />
            <h3 className="text-lg font-bold text-slate-700">Missing Report Code</h3>
            <p className="mt-1 text-sm font-medium text-slate-500">
              Please provide a valid `?reportCode=` parameter in the URL.
            </p>
          </div>
        ) : (
          <ReportViewer reportCode={reportCode} reportName={reportName} />
        )}
      </div>
    </div>
  );
}
