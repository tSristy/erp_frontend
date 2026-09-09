"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Percent, Save, Undo2 } from "lucide-react";
import type { TaxSlabFormData } from "@/types/hr/tax-slab";
import type { HrFormMode } from "@/types/hr/hr";
import {
  buildTaxSlabPayload,
  createTaxSlab,
  emptyTaxSlabFormData,
  getTaxSlabById,
  updateTaxSlab,
} from "@/services/hr/tax-slab-service";

type TaxSlabFormProps = {
  mode?: HrFormMode;
  id?: string | null;
};

const inputClasses =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";
const labelClasses =
  "mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500";

export default function TaxSlabForm({ mode = "create", id = null }: TaxSlabFormProps) {
  const router = useRouter();
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";
  const [formData, setFormData] = useState<TaxSlabFormData>({ ...emptyTaxSlabFormData });
  const [loading, setLoading] = useState(isEditMode || isViewMode);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const pageTitle = useMemo(() => {
    if (isViewMode) return "View Tax Slab";
    if (isEditMode) return "Edit Tax Slab";
    return "Create New Tax Slab";
  }, [isEditMode, isViewMode]);

  useEffect(() => {
    let cancelled = false;

    async function loadRecord() {
      if (!isEditMode && !isViewMode) {
        setLoading(false);
        return;
      }
      if (!id) {
        setErrorMessage("Tax slab ID is required.");
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        const data = await getTaxSlabById(id);
        if (!cancelled) setFormData(data);
      } catch (error) {
        if (!cancelled) {
          setErrorMessage(error instanceof Error ? error.message : "Failed to load tax slab.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadRecord();
    return () => {
      cancelled = true;
    };
  }, [id, isEditMode, isViewMode]);

  const updateForm = <K extends keyof TaxSlabFormData>(
    key: K,
    value: TaxSlabFormData[K],
  ) => setFormData((previous) => ({ ...previous, [key]: value }));

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isViewMode) {
      router.back();
      return;
    }

    try {
      setSaving(true);
      setErrorMessage("");
      const payload = buildTaxSlabPayload(formData);
      if (isEditMode) {
        if (!id) throw new Error("Tax slab ID is required.");
        await updateTaxSlab(id, payload);
      } else {
        await createTaxSlab(payload);
      }
      router.push("/hr/taxslab");
      router.refresh();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Failed to save tax slab.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="min-h-screen bg-white p-10"><div className="animate-pulse py-20 text-center text-sm text-slate-400">Loading tax slab...</div></div>;
  }

  return (
    <form onSubmit={handleSubmit} className="min-h-screen bg-white px-10 pb-36 font-sans">
      <div className="sticky top-0 z-10 flex items-center justify-between bg-white py-10">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">{pageTitle}</h1>
          <p className="text-xs font-medium text-slate-500">HR Management · Tax Slab</p>
        </div>
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => router.back()} className="flex items-center gap-2 rounded-lg px-5 py-2 text-xs font-bold uppercase text-slate-500 hover:bg-slate-50 hover:cursor-pointer">
            <Undo2 size={16} />{isViewMode ? "Back" : "Discard"}
          </button>
          {!isViewMode && (
            <button type="submit" disabled={saving} className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white hover:bg-blue-700 disabled:opacity-70 hover:cursor-pointer">
              <Save size={16} />{saving ? "Saving..." : isEditMode ? "Update now" : "Save now"}
            </button>
          )}
        </div>
      </div>

      {errorMessage && <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">{errorMessage}</div>}

      <div className="mx-auto grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm">
            <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
              <div className="rounded-lg bg-blue-50 p-2 text-accent-blue"><Percent size={18} /></div>
              <div>
                <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Tax Slab Information</h3>
                <p className="text-xs text-slate-500">Set taxable amount range and percentage.</p>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <label className={labelClasses}>From Amount *</label>
                <input type="number" min="0" step="0.01" disabled={isViewMode || saving} required className={inputClasses} value={formData.fromAmount} onChange={(event) => updateForm("fromAmount", event.target.value)} />
              </div>
              <div>
                <label className={labelClasses}>To Amount *</label>
                <input type="number" min="0" step="0.01" disabled={isViewMode || saving} required className={inputClasses} value={formData.toAmount} onChange={(event) => updateForm("toAmount", event.target.value)} />
              </div>
              <div>
                <label className={labelClasses}>Percentage *</label>
                <input type="number" min="0" max="100" step="0.01" disabled={isViewMode || saving} required className={inputClasses} value={formData.percentage} onChange={(event) => updateForm("percentage", event.target.value)} />
              </div>
            </div>
          </div>
        </div>
        <div className="lg:col-span-4">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <div className="mb-3 flex items-center gap-2"><Percent size={18} className="text-accent-blue" /><h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Tax Slab Setup</h3></div>
            <p className="text-xs leading-relaxed text-slate-500">The range and percentage are saved directly through the Tax Slab API.</p>
          </div>
        </div>
      </div>
    </form>
  );
}
