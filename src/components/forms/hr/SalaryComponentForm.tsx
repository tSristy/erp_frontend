"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Banknote, ChevronDown, Save, Undo2 } from "lucide-react";
import type { SalaryComponentFormData } from "@/types/hr/salary-component";
import type { HrFormMode, HrSelectOption } from "@/types/hr/hr";
import { hrSelectOptions } from "@/services/hr/hr-service";
import {
  buildSalaryComponentPayload,
  createSalaryComponent,
  emptySalaryComponentFormData,
  getSalaryComponentById,
  updateSalaryComponent,
} from "@/services/hr/salary-component-service";

type SalaryComponentFormProps = {
  mode?: HrFormMode;
  id?: string | null;
};

const inputClasses =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";
const labelClasses =
  "mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500";

export default function SalaryComponentForm({ mode = "create", id = null }: SalaryComponentFormProps) {
  const router = useRouter();
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";
  const [formData, setFormData] = useState<SalaryComponentFormData>({
    ...emptySalaryComponentFormData,
  });
  const [loading, setLoading] = useState(isEditMode || isViewMode);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const pageTitle = useMemo(() => {
    if (isViewMode) return "View Salary Component";
    if (isEditMode) return "Edit Salary Component";
    return "Create New Salary Component";
  }, [isEditMode, isViewMode]);

  useEffect(() => {
    let cancelled = false;
    async function loadRecord() {
      if (!isEditMode && !isViewMode) {
        setLoading(false);
        return;
      }
      if (!id) {
        setErrorMessage("Salary component ID is required.");
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        const data = await getSalaryComponentById(id);
        if (!cancelled) setFormData(data);
      } catch (error) {
        if (!cancelled) setErrorMessage(error instanceof Error ? error.message : "Failed to load salary component.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void loadRecord();
    return () => { cancelled = true; };
  }, [id, isEditMode, isViewMode]);

  const updateForm = <K extends keyof SalaryComponentFormData>(
    key: K,
    value: SalaryComponentFormData[K],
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
      const payload = buildSalaryComponentPayload(formData);
      if (isEditMode) {
        if (!id) throw new Error("Salary component ID is required.");
        await updateSalaryComponent(id, payload);
      } else {
        await createSalaryComponent(payload);
      }
      router.push("/hr/salarycomponent");
      router.refresh();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Failed to save salary component.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="min-h-screen bg-white p-10"><div className="animate-pulse py-20 text-center text-sm text-slate-400">Loading salary component...</div></div>;

  return (
    <form onSubmit={handleSubmit} className="min-h-screen bg-white px-10 pb-36 font-sans">
      <div className="sticky top-0 z-10 flex items-center justify-between bg-white py-10">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">{pageTitle}</h1>
          <p className="text-xs font-medium text-slate-500">HR Management · Salary Component</p>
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
              <div className="rounded-lg bg-blue-50 p-2 text-accent-blue"><Banknote size={18} /></div>
              <div>
                <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Salary Component Information</h3>
                <p className="text-xs text-slate-500">Set payroll earning/deduction calculation details.</p>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <label className={labelClasses}>Name *</label>
                <input type="text" disabled={isViewMode || saving} required className={inputClasses} value={formData.name} onChange={(event) => updateForm("name", event.target.value)} />
              </div>
              <div>
                <label className={labelClasses}>Type *</label>
                <SelectField disabled={isViewMode || saving} required value={formData.type} onChange={(value) => updateForm("type", value)} options={hrSelectOptions.salaryComponentTypes} placeholder="Select Type" />
              </div>
              <div>
                <label className={labelClasses}>Calculation Method *</label>
                <SelectField disabled={isViewMode || saving} required value={formData.calculationMethod} onChange={(value) => updateForm("calculationMethod", value)} options={hrSelectOptions.calculationMethods} placeholder="Select Method" />
              </div>
              <div>
                <label className={labelClasses}>Amount *</label>
                <input type="number" min="0" step="0.01" disabled={isViewMode || saving} required className={inputClasses} value={formData.amount} onChange={(event) => updateForm("amount", event.target.value)} />
              </div>
              <div className="md:col-span-2">
                <label className={labelClasses}>Description</label>
                <textarea rows={4} disabled={isViewMode || saving} className={`${inputClasses} resize-none`} value={formData.description} onChange={(event) => updateForm("description", event.target.value)} />
              </div>
            </div>
          </div>
        </div>
        <div className="lg:col-span-4">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <div className="mb-3 flex items-center gap-2"><Banknote size={18} className="text-accent-blue" /><h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Payroll Setup</h3></div>
            <p className="text-xs leading-relaxed text-slate-500">Type and calculation method are controlled values; the component record itself is persisted by the backend.</p>
          </div>
        </div>
      </div>
    </form>
  );
}

function SelectField({
  disabled,
  required,
  value,
  onChange,
  options,
  placeholder,
}: {
  disabled?: boolean;
  required?: boolean;
  value: string;
  onChange: (value: string) => void;
  options: HrSelectOption[];
  placeholder: string;
}) {
  return (
    <div className="relative">
      <select disabled={disabled} required={required} value={value} onChange={(event) => onChange(event.target.value)} className={`${inputClasses} appearance-none pr-10`}>
        <option value="">{placeholder}</option>
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
      <ChevronDown size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
    </div>
  );
}
