"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Percent, Save, Undo2 } from "lucide-react";
import type { TaxSlabFormData, HrFormMode } from "@/types/hr/hr";
import { emptyTaxSlabFormData, findTaxSlabFormData } from "@/services/hr/hr-service";

type TaxSlabFormProps = {
  mode?: HrFormMode;
  id?: string | null;
};

const inputClasses =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";

const labelClasses =
  "mb-1.5 ml-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500";

export default function TaxSlabForm({ mode = "create", id = null }: TaxSlabFormProps) {
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";

  const pageTitle = useMemo(() => {
    if (isViewMode) return "View Tax Slab";
    if (isEditMode) return "Edit Tax Slab";
    return "Create New Tax Slab";
  }, [isEditMode, isViewMode]);

  const initialFormData = useMemo(
    () => (mode === "create" ? { ...emptyTaxSlabFormData } : findTaxSlabFormData(id)),
    [id, mode],
  );

  return (
    <TaxSlabFormManageForm
      key={`${mode}:${id ?? "new"}`}
      id={id}
      pageTitle={pageTitle}
      isViewMode={isViewMode}
      isEditMode={isEditMode}
      initialFormData={initialFormData}
    />
  );
}

function TaxSlabFormManageForm({
  id,
  pageTitle,
  isViewMode,
  isEditMode,
  initialFormData,
}: {
  id: string | null;
  pageTitle: string;
  isViewMode: boolean;
  isEditMode: boolean;
  initialFormData: TaxSlabFormData;
}) {
  const router = useRouter();
  const [formData, setFormData] = useState<TaxSlabFormData>(initialFormData);

  const updateForm = <K extends keyof TaxSlabFormData>(key: K, value: TaxSlabFormData[K]) => {
    setFormData((previous) => ({ ...previous, [key]: value }));
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    if (isViewMode) {
      router.back();
      return;
    }

    console.log(isEditMode ? "Updating Tax Slab:" : "Creating Tax Slab:", { id, ...formData });
    router.push("/hr/taxslab");
  };

  return (
    <form onSubmit={handleSubmit} className="min-h-screen bg-white px-10 pb-36 font-sans">
      <div className="sticky left-0 right-0 top-0 z-10 mx-auto flex items-center justify-between bg-white py-10">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">{pageTitle}</h1>
          <p className="text-xs font-medium text-slate-500">HR Management · Tax Slab</p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="flex items-center gap-2 rounded-lg px-5 py-2 text-xs font-bold uppercase text-slate-500 transition-all hover:bg-slate-50"
          >
            <Undo2 size={16} />
            {isViewMode ? "Back" : "Discard"}
          </button>

          {!isViewMode && (
            <button
              type="submit"
              className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700"
            >
              <Save size={16} />
              {isEditMode ? "Update now" : "Save now"}
            </button>
          )}
        </div>
      </div>

      <div className="mx-auto grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
            <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
              <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
                <Percent size={18} />
              </div>
              <div>
                <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Tax Slab Information</h3>
                <p className="text-xs text-slate-500">Set salary amount range and tax percentage.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <label className={labelClasses}>From Amount *</label>
                <input
                  type="number"
                  disabled={isViewMode}
                  required
                  className={inputClasses}
                  placeholder="0"
                  value={formData.fromAmount}
                  onChange={(event) => updateForm("fromAmount", event.target.value)}
                />
              </div>
              <div>
                <label className={labelClasses}>To Amount *</label>
                <input
                  type="number"
                  disabled={isViewMode}
                  required
                  className={inputClasses}
                  placeholder="0"
                  value={formData.toAmount}
                  onChange={(event) => updateForm("toAmount", event.target.value)}
                />
              </div>
              <div>
                <label className={labelClasses}>Percentage *</label>
                <input
                  type="number"
                  disabled={isViewMode}
                  required
                  className={inputClasses}
                  placeholder="0"
                  value={formData.percentage}
                  onChange={(event) => updateForm("percentage", event.target.value)}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
            <div className="mb-3 flex items-center gap-2">
              <Percent size={18} className="text-accent-blue" />
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Tax Slab Setup</h3>
            </div>
            <p className="text-xs leading-relaxed text-slate-500">Set salary amount range and tax percentage.</p>
          </div>
        </div>
      </div>
    </form>
  );
}

