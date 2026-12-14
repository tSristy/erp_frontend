"use client";

import { useEffect, useState } from "react";
import { Download, FileDown, Printer } from "lucide-react";
import { getCompanyById } from "@/services/organizations/company-service";
import { getCurrentCompanyId } from "@/utils/company-context";
import {
  downloadOperationalReportCsv,
  openOperationalReportPrintPreview,
  type OperationalReportExport,
} from "@/utils/reports/operational-report-export";

type Props = {
  report: Omit<OperationalReportExport, "companyName" | "companyCode" | "currencyCode"> | null;
  disabled?: boolean;
  companyScope: "current" | "selected" | "all";
  selectedCompanyId?: string | number;
  fallbackCompanyName?: string;
};

type CompanyPrintInfo = { name: string; code: string; currencyCode: string };

/** The same toolbar is used by every supported Inventory and Sales report. */
export default function OperationalReportActions({
  report, disabled = false, companyScope, selectedCompanyId, fallbackCompanyName,
}: Props) {
  const [company, setCompany] = useState<CompanyPrintInfo | null>(null);
  const [companyLoading, setCompanyLoading] = useState(false);
  const [companyWarning, setCompanyWarning] = useState("");
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setActionError("");
    if (companyScope === "all") {
      setCompany(null);
      setCompanyLoading(false);
      setCompanyWarning("");
      return;
    }
    const id = companyScope === "selected" ? selectedCompanyId : getCurrentCompanyId();
    if (!id) {
      setCompany(null);
      setCompanyLoading(false);
      setCompanyWarning("Company is not selected; report will not assume a currency.");
      return;
    }
    setCompanyLoading(true);
    setCompany(null);
    setCompanyWarning("");
    getCompanyById(id)
      .then((result) => {
        if (cancelled) return;
        setCompany({ name: result.name || fallbackCompanyName || "NexERP", code: result.code || "", currencyCode: result.currencyCode || "" });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setCompanyWarning(`Company details could not be loaded: ${error instanceof Error ? error.message : "API error"}`);
        setCompany(null);
      })
      .finally(() => { if (!cancelled) setCompanyLoading(false); });
    return () => { cancelled = true; };
  }, [companyScope, selectedCompanyId, fallbackCompanyName]);

  const ready = Boolean(report) && !disabled && !companyLoading;
  const prepare = (): OperationalReportExport | null => {
    if (!report || !ready) return null;
    const companyName = companyScope === "all"
      ? "All Companies"
      : company?.name || fallbackCompanyName || "NexERP";
    return {
      ...report,
      companyName,
      companyCode: company?.code || "",
      currencyCode: companyScope === "all" ? "Multiple / not specified" : company?.currencyCode || "",
    };
  };

  const printReport = () => {
    const prepared = prepare();
    if (!prepared) return;
    setActionError("");
    try {
      if (!openOperationalReportPrintPreview(prepared)) {
        setActionError("Pop-up blocked. Allow pop-ups for the ERP site, then try Print / Save PDF again.");
      }
    } catch (error: unknown) {
      setActionError(error instanceof Error ? error.message : "Could not open report print preview.");
    }
  };

  const downloadCsv = () => {
    const prepared = prepare();
    if (!prepared) return;
    setActionError("");
    try { downloadOperationalReportCsv(prepared); }
    catch (error: unknown) {
      setActionError(error instanceof Error ? error.message : "Unable to download CSV file.");
    }
  };

  const baseClass = "inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40";
  return (
    <div className="flex flex-col items-start gap-1.5 sm:items-end">
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={printReport} disabled={!ready}
          className={`${baseClass} border border-slate-200 bg-white text-slate-700 hover:bg-slate-50`}
          title="Open a professional full-report print preview">
          <Printer size={15} /> Print
        </button>
        <button type="button" onClick={printReport} disabled={!ready}
          className={`${baseClass} border border-slate-200 bg-white text-slate-700 hover:bg-slate-50`}
          title="Print preview > Destination: Save as PDF">
          <FileDown size={15} /> Save PDF
        </button>
        <button type="button" onClick={downloadCsv} disabled={!ready}
          className={`${baseClass} bg-slate-900 text-white hover:bg-slate-700`}
          title="Download every generated report row as Excel-compatible CSV">
          <Download size={15} /> Download CSV
        </button>
      </div>
      <p className="text-[11px] text-slate-500">
        {companyLoading ? "Loading company print information..." : "Print / PDF / CSV include all generated rows, not just the current page."}
      </p>
      {companyWarning && <p className="max-w-lg text-[11px] text-amber-700" role="status">{companyWarning}</p>}
      {actionError && <p className="max-w-lg text-[11px] text-red-600" role="alert">{actionError}</p>}
    </div>
  );
}
