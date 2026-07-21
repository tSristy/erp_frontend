"use client";

import React, { useMemo } from "react";
import { useRouter } from "next/navigation";
import { BarChart3, Undo2 } from "lucide-react";
import type { AccountBalanceFormData, FinanceFormMode } from "@/types/finance/finance";
import { findAccountBalanceFormData } from "@/services/finance/finance-service";

type AccountBalanceFormProps = {
  mode?: FinanceFormMode;
  id?: string | null;
};

const inputClasses =
  "w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-600 outline-none disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";

const labelClasses =
  "mb-1.5 ml-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500";

export default function AccountBalanceForm({ id = null }: AccountBalanceFormProps) {
  const initialFormData = useMemo(() => findAccountBalanceFormData(id), [id]);

  return <AccountBalanceViewForm key={`view:${id ?? "new"}`} initialFormData={initialFormData} />;
}

function AccountBalanceViewForm({ initialFormData }: { initialFormData: AccountBalanceFormData }) {
  const router = useRouter();

  const openingNet = Number(initialFormData.openingDebit || 0) - Number(initialFormData.openingCredit || 0);
  const periodNet = Number(initialFormData.periodDebit || 0) - Number(initialFormData.periodCredit || 0);
  const closingNet = Number(initialFormData.closingDebit || 0) - Number(initialFormData.closingCredit || 0);

  return (
    <div className="min-h-screen bg-white px-10 pb-36 font-sans">
      <div className="sticky left-0 right-0 top-0 z-10 mx-auto flex items-center justify-between bg-white py-10">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">View Account Balance</h1>
          <p className="text-xs font-medium text-slate-500">Finance Management · Account Balance</p>
        </div>

        <button
          type="button"
          onClick={() => router.back()}
          className="flex items-center gap-2 rounded-lg px-5 py-2 text-xs font-bold uppercase text-slate-500 transition-all hover:bg-slate-50"
        >
          <Undo2 size={16} />
          Back
        </button>
      </div>

      <div className="mx-auto grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
            <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
              <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
                <BarChart3 size={18} />
              </div>
              <div>
                <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Balance Information</h3>
                <p className="text-xs text-slate-500">Account balance is list and view only.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <ReadonlyField label="Account" value={initialFormData.account} />
              <ReadonlyField label="Branch" value={initialFormData.branch} />
              <ReadonlyField label="Fiscal Year" value={initialFormData.fiscalYear} />
              <ReadonlyField label="Fiscal Period" value={initialFormData.fiscalPeriod} />
              <ReadonlyField label="Opening Debit" value={initialFormData.openingDebit} />
              <ReadonlyField label="Opening Credit" value={initialFormData.openingCredit} />
              <ReadonlyField label="Period Debit" value={initialFormData.periodDebit} />
              <ReadonlyField label="Period Credit" value={initialFormData.periodCredit} />
              <ReadonlyField label="Closing Debit" value={initialFormData.closingDebit} />
              <ReadonlyField label="Closing Credit" value={initialFormData.closingCredit} />
            </div>
          </div>
        </div>

        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
            <div className="mb-3 flex items-center gap-2">
              <BarChart3 size={18} className="text-accent-blue" />
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Balance Summary</h3>
            </div>
            <div className="space-y-3 text-sm">
              <SummaryRow label="Opening Net" value={openingNet.toFixed(2)} />
              <SummaryRow label="Period Net" value={periodNet.toFixed(2)} />
              <SummaryRow label="Closing Net" value={closingNet.toFixed(2)} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ReadonlyField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <label className={labelClasses}>{label}</label>
      <input type="text" disabled className={inputClasses} value={value} readOnly />
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
      <span className="text-xs font-bold uppercase text-slate-500">{label}</span>
      <span className="font-semibold text-slate-900">{value}</span>
    </div>
  );
}
