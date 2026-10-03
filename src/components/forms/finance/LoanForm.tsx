"use client";
import SearchableSelect from "@/components/ui/SearchableSelect";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Save, Undo2, LayoutTemplate, Settings2 } from "lucide-react";
import { createLoan, updateLoan, getLoanById } from "@/services/finance/loan-service";
import type { LoanPayload } from "@/types/finance/loan";
import type { FinanceFormMode } from "@/types/finance/finance";

const simpleInputClasses =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:bg-slate-50 disabled:text-slate-500";
const labelClasses =
  "mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500";

export default function LoanForm({ mode = "create", id }: { mode?: FinanceFormMode; id?: string; }) {
  const router = useRouter();
  const isView = mode === "view";
  const isEdit = mode === "edit";

  const [loading, setLoading] = useState(isView || isEdit);
  const [formData, setFormData] = useState<LoanPayload>({
    code: "",
    name: "",
    principalAmount: 0,
    interestRate: 0,
    active: true,
  });
  const [accountOptions, setAccountOptions] = useState<{ label: string; value: number; }[]>([]);

  const titlePrefix = mode === "edit" ? "Edit" : mode === "view" ? "View" : "Create New";

  useEffect(() => {
    async function loadData() {
      if (id && (isView || isEdit)) {
        try {
          const data = await getLoanById(id);
          setFormData(data);
        } catch (error) {
          console.error("Failed to load loan:", error);
        } finally {
          setLoading(false);
        }
      }
    }
    loadData();

    async function loadOptions() {
      try {
        const { api } = await import("@/utils/api.service");
        const res = await api.get("/api/v1/finance/accounts?size=1000");
        const items = res.data?.content || res.data || [];
        setAccountOptions(items.map((acc: any) => ({
          label: `${acc.name} (${acc.code})`,
          value: acc.id
        })));
      } catch (error) {
        console.error("Failed to load accounts", error);
      }
    }
    loadOptions();
  }, [id, isView, isEdit]);

  const saveRecord = async () => {
    if (isView) return;
    try {
      if (mode === "edit" && id) {
        await updateLoan(id, formData);
      } else {
        await createLoan(formData);
      }
      router.push("/finance/loan");
    } catch (error) {
      console.error("Error saving loan:", error);
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    saveRecord();
  };

  if (loading) return <div className="p-10 text-slate-500">Loading...</div>;

  return (
    <div className="min-h-screen bg-white px-10 pb-10 font-sans">
      <div className="sticky left-0 right-0 top-0 z-10 mx-auto flex items-center justify-between bg-white py-10">
        <div className="flex items-center gap-4">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">
              {titlePrefix} Loan
            </h1>
            <p className="text-xs font-medium text-slate-500">
              Finance Management
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="flex items-center gap-2 rounded-lg px-5 py-2 text-xs font-bold uppercase text-slate-500 transition-all hover:bg-slate-50 hover:cursor-pointer"
          >
            <Undo2 size={16} /> Discard
          </button>
          {!isView && (
            <button
              type="button"
              onClick={saveRecord}
              className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700 hover:cursor-pointer"
            >
              <Save size={16} /> Save now
            </button>
          )}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mx-auto grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
            <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
              <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
                <LayoutTemplate size={18} />
              </div>
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                Loan Profile
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <label className={labelClasses}>Code</label>
                <input disabled={isView || isEdit} className={simpleInputClasses} placeholder="Auto-generated if left blank" value={formData.code || ""} onChange={(event) => setFormData({ ...formData, code: event.target.value })} />
              </div>
              <div>
                <label className={labelClasses}>Name *</label>
                <input required disabled={isView} className={simpleInputClasses} placeholder="Vehicle Loan" value={formData.name} onChange={(event) => setFormData({ ...formData, name: event.target.value })} />
              </div>
              <div>
                <label className={labelClasses}>Principal Amount *</label>
                <input required type="number" disabled={isView} className={simpleInputClasses} value={formData.principalAmount} onChange={(event) => setFormData({ ...formData, principalAmount: Number(event.target.value) })} />
              </div>
              <div>
                <label className={labelClasses}>Interest Rate (%) *</label>
                <input required type="number" step="0.01" disabled={isView} className={simpleInputClasses} value={formData.interestRate} onChange={(event) => setFormData({ ...formData, interestRate: Number(event.target.value) })} />
              </div>
              <div>
                <label className={labelClasses}>Principal GL Account</label>
                <SearchableSelect disabled={isView} className={simpleInputClasses} value={formData.principalAccount?.id || ""} onChange={(e) => setFormData({ ...formData, principalAccount: e.target.value ? { id: Number(e.target.value) } : null })}>
                  <option value="">Select GL Account</option>
                  {accountOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </SearchableSelect>
              </div>
              <div>
                <label className={labelClasses}>Interest Expense GL Account</label>
                <SearchableSelect disabled={isView} className={simpleInputClasses} value={formData.interestAccount?.id || ""} onChange={(e) => setFormData({ ...formData, interestAccount: e.target.value ? { id: Number(e.target.value) } : null })}>
                  <option value="">Select GL Account</option>
                  {accountOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </SearchableSelect>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
            <div className="mb-6 flex items-center gap-2">
              <Settings2 size={18} className="text-accent-blue" />
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                Configuration
              </h3>
            </div>

            <div className="space-y-3">
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-4 transition-all hover:bg-white">
                <div>
                  <p className="text-xs font-bold uppercase tracking-tighter text-slate-700">
                    Active
                  </p>
                </div>
                <input disabled={isView} type="checkbox" className="h-5 w-5 rounded-md border-slate-300 accent-accent-blue" checked={formData.active} onChange={(event) => setFormData({ ...formData, active: event.target.checked })} />
              </label>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
