"use client";

import React, { Suspense, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Building2, Save, Settings2, Undo2, Landmark } from "lucide-react";
import {
  createCostCenter,
  updateCostCenter,
} from "@/services/finance/cost-center-service";
import type { CostCenterRecord } from "@/types/finance/cost-center";

const simpleInputClasses =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:bg-slate-50 disabled:text-slate-500";
const labelClasses =
  "mb-1.5 ml-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500";

function ManageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const mode = searchParams.get("mode") ?? "create";
  const id = searchParams.get("id");
  const isView = mode === "view";

  const [formData, setFormData] = useState<CostCenterRecord>({
    code: "",
    name: "",
    shortName: "",
    type: "ADMIN",
    category: "",
    allocationMethod: "",
    budgetControlled: false,
    monthlyBudget: 0,
    yearlyBudget: 0,
    active: true,
    effectiveFrom: "",
    effectiveTo: "",
    remarks: "",
  });

  const titlePrefix = mode === "edit" ? "Edit" : mode === "view" ? "View" : "Create New";

  const saveRecord = async () => {
    if (isView) return;
    try {
      if (mode === "edit" && id) {
        await updateCostCenter(id, formData);
      } else {
        await createCostCenter(formData);
      }
      router.push("/finance/cost-center");
    } catch (error) {
      console.error("Error saving cost center:", error);
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    saveRecord();
  };

  return (
    <div className="min-h-screen bg-white px-10 pb-10 font-sans">
      <div className="sticky left-0 right-0 top-0 z-10 mx-auto flex items-center justify-between bg-white py-10">
        <div className="flex items-center gap-4">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">
              {titlePrefix} Cost Center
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
            className="flex items-center gap-2 rounded-lg px-5 py-2 text-xs font-bold uppercase text-slate-500 transition-all hover:bg-slate-50"
          >
            <Undo2 size={16} /> Discard
          </button>
          {!isView && (
            <button
              type="button"
              onClick={saveRecord}
              className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700"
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
                <Landmark size={18} />
              </div>
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                Cost Center Profile
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <label className={labelClasses}>Code</label>
                <input disabled={isView} className={simpleInputClasses} placeholder="CC-001" value={formData.code} onChange={(event) => setFormData({ ...formData, code: event.target.value })} />
              </div>
              <div>
                <label className={labelClasses}>Name</label>
                <input disabled={isView} className={simpleInputClasses} placeholder="Main Office IT" value={formData.name} onChange={(event) => setFormData({ ...formData, name: event.target.value })} />
              </div>
              <div>
                <label className={labelClasses}>Short Name</label>
                <input disabled={isView} className={simpleInputClasses} placeholder="IT-HQ" value={formData.shortName || ""} onChange={(event) => setFormData({ ...formData, shortName: event.target.value })} />
              </div>
              <div>
                <label className={labelClasses}>Type</label>
                <select disabled={isView} className={simpleInputClasses} value={formData.type || ""} onChange={(event) => setFormData({ ...formData, type: event.target.value as any })}>
                  <option value="DIRECT">Direct</option>
                  <option value="INDIRECT">Indirect</option>
                  <option value="ADMIN">Admin</option>
                  <option value="SHARED">Shared</option>
                  <option value="PRODUCTION">Production</option>
                </select>
              </div>
              <div>
                <label className={labelClasses}>Category</label>
                <select disabled={isView} className={simpleInputClasses} value={formData.category || ""} onChange={(event) => setFormData({ ...formData, category: event.target.value })}>
                  <option value="">Select Category</option>
                  <option value="HR">HR</option>
                  <option value="IT">IT</option>
                  <option value="SALES">Sales</option>
                  <option value="FINANCE">Finance</option>
                  <option value="LOGISTICS">Logistics</option>
                </select>
              </div>
              <div>
                <label className={labelClasses}>Allocation Method</label>
                <select disabled={isView} className={simpleInputClasses} value={formData.allocationMethod || ""} onChange={(event) => setFormData({ ...formData, allocationMethod: event.target.value })}>
                  <option value="">Select Method</option>
                  <option value="MANUAL">Manual</option>
                  <option value="HEADCOUNT">Headcount</option>
                  <option value="REVENUE">Revenue</option>
                  <option value="AREA">Area</option>
                </select>
              </div>
              <div>
                <label className={labelClasses}>Effective From</label>
                <input disabled={isView} type="date" className={simpleInputClasses} value={formData.effectiveFrom || ""} onChange={(event) => setFormData({ ...formData, effectiveFrom: event.target.value })} />
              </div>
              <div>
                <label className={labelClasses}>Effective To</label>
                <input disabled={isView} type="date" className={simpleInputClasses} value={formData.effectiveTo || ""} onChange={(event) => setFormData({ ...formData, effectiveTo: event.target.value })} />
              </div>
              <div className="md:col-span-2">
                <label className={labelClasses}>Remarks</label>
                <textarea disabled={isView} rows={3} className={simpleInputClasses} placeholder="Additional notes..." value={formData.remarks || ""} onChange={(event) => setFormData({ ...formData, remarks: event.target.value })} />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
            <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
              <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
                <Building2 size={18} />
              </div>
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                Budget Control
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="md:col-span-2">
                <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-4 transition-all hover:bg-white">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-tighter text-slate-700">
                      Enable Budget Control
                    </p>
                  </div>
                  <input disabled={isView} type="checkbox" className="h-5 w-5 rounded-md border-slate-300 accent-accent-blue" checked={formData.budgetControlled || false} onChange={(event) => setFormData({ ...formData, budgetControlled: event.target.checked })} />
                </label>
              </div>
              {formData.budgetControlled && (
                <>
                  <div>
                    <label className={labelClasses}>Monthly Budget</label>
                    <input disabled={isView} type="number" className={simpleInputClasses} value={formData.monthlyBudget || 0} onChange={(event) => setFormData({ ...formData, monthlyBudget: Number(event.target.value) })} />
                  </div>
                  <div>
                    <label className={labelClasses}>Yearly Budget</label>
                    <input disabled={isView} type="number" className={simpleInputClasses} value={formData.yearlyBudget || 0} onChange={(event) => setFormData({ ...formData, yearlyBudget: Number(event.target.value) })} />
                  </div>
                </>
              )}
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

          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
            <div className="mb-6 flex items-center gap-2">
              <Landmark size={18} className="text-accent-blue" />
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                Assignment
              </h3>
            </div>

            <div className="space-y-3">
              <div className="rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Mode
                </span>
                <p className="mt-1 text-xs font-semibold text-slate-700">
                  {mode.toUpperCase()}
                </p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Record ID
                </span>
                <p className="mt-1 text-xs font-semibold text-slate-700">
                  {formData.id ? String(formData.id) : "New"}
                </p>
              </div>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}

export default function ManagePage() {
  return (
    <Suspense fallback={<div className="p-10 text-sm text-slate-400">Loading form...</div>}>
      <ManageContent />
    </Suspense>
  );
}
