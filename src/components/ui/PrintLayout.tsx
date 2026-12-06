"use client";

import React, { useEffect, useState } from "react";
import { Printer, X, RefreshCw } from "lucide-react";
import { getCurrentCompanyId } from "@/utils/company-context";
import { getCompanyById } from "@/services/organizations/company-service";
import type { CompanyFormData } from "@/types/organizations/company";

export default function PrintLayout({ children, title, documentNo, referencesLoading = false }: {
  children: React.ReactNode;
  title: string;
  documentNo?: string;
  referencesLoading?: boolean;
}) {
  const [company, setCompany] = useState<CompanyFormData | null>(null);
  const [companyLoading, setCompanyLoading] = useState(true);
  const [companyError, setCompanyError] = useState("");

  useEffect(() => {
    let active = true;
    const companyId = getCurrentCompanyId();
    if (!companyId) {
      setCompanyError("Logged-in company context is missing. Refresh or sign in again before printing.");
      setCompany(null);
      setCompanyLoading(false);
      return;
    }
    setCompanyLoading(true);
    getCompanyById(companyId).then((record) => {
      if (!active) return;
      if (!record.name) throw new Error("Company name is missing from organization master data.");
      setCompany(record);
      setCompanyError("");
    }).catch((error: unknown) => {
      if (!active) return;
      setCompany(null);
      setCompanyError(error instanceof Error ? error.message : "Company details could not be loaded.");
    }).finally(() => { if (active) setCompanyLoading(false); });
    return () => { active = false; };
  }, []);

  const printingReady = !companyLoading && !referencesLoading && Boolean(company?.name);
  const addressParts = [company?.address, [company?.city, company?.district, company?.country].filter(Boolean).join(", ")].filter(Boolean);
  const contact = [company?.phone, company?.mobile].filter(Boolean).join(" / ");

  return (
    <div className="erp-print-root min-h-screen bg-slate-100 print:bg-white flex justify-center py-10 print:py-0 font-sans text-slate-900">
      <div className="fixed top-6 right-6 flex flex-col gap-3 print:hidden z-50">
        <button type="button" disabled={!printingReady}
          onClick={() => window.print()}
          className="bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 disabled:cursor-not-allowed text-white p-3 rounded-full shadow-lg transition-transform hover:scale-110 flex items-center justify-center"
          title={printingReady ? "Print Document" : "Loading company and document names"}>
          {printingReady ? <Printer size={20} /> : <RefreshCw className="animate-spin" size={20} />}
        </button>
        <button type="button" onClick={() => window.close()}
          className="bg-white hover:bg-slate-50 text-slate-700 p-3 rounded-full shadow-lg border border-slate-200 transition-transform hover:scale-110 flex items-center justify-center"
          title="Close Window"><X size={20} /></button>
      </div>

      <div className="erp-print-sheet w-[210mm] min-h-[297mm] bg-white shadow-xl print:shadow-none p-12 print:p-0 relative flex flex-col">
        {companyError && <div role="alert" className="mb-5 border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          Company information is unavailable: {companyError}. Document printing is disabled until the real company profile can be loaded.
        </div>}
        <header className="erp-print-header flex justify-between items-start gap-6 border-b-2 border-slate-900 pb-8 mb-8">
          <div className="min-w-0 flex-1">
            <h1 className="text-4xl font-black text-slate-900 uppercase tracking-tight">{title}</h1>
            {documentNo && <p className="text-slate-500 font-medium mt-2 text-lg">No. {documentNo}</p>}
          </div>
          <div className="text-right max-w-[45%] min-w-0 break-words">
            <h2 className="text-xl font-bold text-slate-900 uppercase tracking-wider">{companyLoading ? "Loading company..." : company?.name || "Company details unavailable"}</h2>
            {addressParts.map((address, idx) => <p key={idx} className="text-sm text-slate-500 mt-1">{address}</p>)}
            {company?.email && <p className="text-sm text-slate-500 mt-1 font-medium">{company.email}</p>}
            {contact && <p className="text-sm text-slate-500">{contact}</p>}
          </div>
        </header>
        {referencesLoading && <p className="mb-4 text-sm text-slate-500 print:hidden">Resolving names from ERP master data...</p>}
        <main className="erp-print-content flex-1">{children}</main>
        <footer className="erp-print-footer mt-16 pt-8 border-t border-slate-200 text-center text-xs text-slate-400 font-medium uppercase tracking-wider">
          <p>This is a computer-generated document. No signature is required.</p>
        </footer>
      </div>
    </div>
  );
}
