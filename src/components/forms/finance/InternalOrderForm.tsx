"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Save, Undo2, LayoutTemplate, Settings2 } from "lucide-react";
import {
  createInternalOrder,
  updateInternalOrder,
  getInternalOrderById
} from "@/services/finance/internal-order-service";
import type { InternalOrderPayload } from "@/types/finance/internal-order";
import type { FinanceFormMode } from "@/types/finance/finance";

const simpleInputClasses =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:bg-slate-50 disabled:text-slate-500";
const labelClasses =
  "mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500";

export default function InternalOrderForm({ mode = "create", id }: { mode?: FinanceFormMode; id?: string }) {
  const router = useRouter();
  const isView = mode === "view";
  const isEdit = mode === "edit";
  
  const [loading, setLoading] = useState(isView || isEdit);
  const [formData, setFormData] = useState<InternalOrderPayload>({
    code: "",
    name: "",
    description: "",
    budget: 0,
    utilizedAmount: 0,
    availableBudget: 0,
    budgetControlled: true,
    active: true,
  });

  const titlePrefix = mode === "edit" ? "Edit" : mode === "view" ? "View" : "Create New";

  useEffect(() => {
    async function loadData() {
      if (id && (isView || isEdit)) {
        try {
          const data = await getInternalOrderById(id);
          const resolvedName = data.description || data.name || "";
          const budget = Number(data.budget || 0);
          const utilizedAmount = Number(data.utilizedAmount || 0);
          const availableBudget =
            data.availableBudget !== undefined
              ? Number(data.availableBudget)
              : budget - utilizedAmount;
          setFormData({
            code: data.code || "",
            name: resolvedName,
            description: resolvedName,
            budget,
            utilizedAmount,
            availableBudget,
            budgetControlled: data.budgetControlled ?? true,
            active: data.active ?? true,
          });
        } catch (error) {
          console.error("Failed to load internal order:", error);
        } finally {
          setLoading(false);
        }
      }
    }
    loadData();
  }, [id, isView, isEdit]);

  const saveRecord = async () => {
    if (isView) return;
    try {
      const payload: InternalOrderPayload = {
        ...formData,
        name: formData.description || formData.name || "",
        description: formData.description || formData.name || "",
      };
      if (mode === "edit" && id) {
        await updateInternalOrder(id, payload);
      } else {
        await createInternalOrder(payload);
      }
      router.push("/finance/internal-order");
    } catch (error) {
      console.error("Error saving internal order:", error);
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
              {titlePrefix} Internal Order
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
                Internal Order Profile
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <label className={labelClasses}>Code</label>
                <input disabled={isView || isEdit} className={simpleInputClasses} placeholder="Auto-generated if left blank" value={formData.code || ""} onChange={(event) => setFormData({ ...formData, code: event.target.value })} />
              </div>
              <div>
                <label className={labelClasses}>Name / Description *</label>
                <input required disabled={isView} className={simpleInputClasses} placeholder="Marketing Event" value={formData.description || formData.name || ""} onChange={(event) => setFormData({ ...formData, name: event.target.value, description: event.target.value })} />
              </div>
              <div>
                <label className={labelClasses}>Allocated Budget *</label>
                <input required type="number" step="0.01" disabled={isView} className={simpleInputClasses} value={formData.budget} onChange={(event) => setFormData({ ...formData, budget: Number(event.target.value) })} />
              </div>
              <div>
                <label className={labelClasses}>Utilized Amount</label>
                <input type="number" step="0.01" disabled className={simpleInputClasses} value={Number(formData.utilizedAmount || 0).toFixed(2)} readOnly />
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
            <div className="mb-6 flex items-center gap-2">
              <Settings2 size={18} className="text-accent-blue" />
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                Configuration & Control
              </h3>
            </div>

            <div className="space-y-3">
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-4 transition-all hover:bg-white">
                <div>
                  <p className="text-xs font-bold uppercase tracking-tighter text-slate-700">
                    Budget Control
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Block journal postings that exceed allocated budget
                  </p>
                </div>
                <input disabled={isView} type="checkbox" className="h-5 w-5 rounded-md border-slate-300 accent-accent-blue" checked={formData.budgetControlled ?? true} onChange={(event) => setFormData({ ...formData, budgetControlled: event.target.checked })} />
              </label>

              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-4 transition-all hover:bg-white">
                <div>
                  <p className="text-xs font-bold uppercase tracking-tighter text-slate-700">
                    Active
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Allow posting transactions to this internal order
                  </p>
                </div>
                <input disabled={isView} type="checkbox" className="h-5 w-5 rounded-md border-slate-300 accent-accent-blue" checked={formData.active} onChange={(event) => setFormData({ ...formData, active: event.target.checked })} />
              </label>
            </div>

            <div className="mt-6 space-y-2 border-t border-slate-100 pt-4 text-xs">
              <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-2.5">
                <span className="font-bold uppercase text-slate-500">Allocated Budget</span>
                <span className="font-semibold text-slate-900">${Number(formData.budget || 0).toFixed(2)}</span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-2.5">
                <span className="font-bold uppercase text-slate-500">Utilized Spend</span>
                <span className="font-semibold text-slate-900">${Number(formData.utilizedAmount || 0).toFixed(2)}</span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-blue-50/60 px-4 py-2.5">
                <span className="font-bold uppercase text-accent-blue">Available Budget</span>
                <span className="font-bold text-accent-blue">
                  ${(Number(formData.budget || 0) - Number(formData.utilizedAmount || 0)).toFixed(2)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
