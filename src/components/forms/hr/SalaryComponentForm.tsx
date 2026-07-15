"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Banknote, ChevronDown, Save, Undo2 } from "lucide-react";
import type { SalaryComponentFormData, HrFormMode } from "@/types/hr/hr";
import { emptySalaryComponentFormData, findSalaryComponentFormData, hrSelectOptions } from "@/services/hr/hr-service";

type SalaryComponentFormProps = {
  mode?: HrFormMode;
  id?: string | null;
};

const inputClasses =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";

const labelClasses =
  "mb-1.5 ml-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500";

export default function SalaryComponentForm({ mode = "create", id = null }: SalaryComponentFormProps) {
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";

  const pageTitle = useMemo(() => {
    if (isViewMode) return "View Salary Component";
    if (isEditMode) return "Edit Salary Component";
    return "Create New Salary Component";
  }, [isEditMode, isViewMode]);

  const initialFormData = useMemo(
    () => (mode === "create" ? { ...emptySalaryComponentFormData } : findSalaryComponentFormData(id)),
    [id, mode],
  );

  return (
    <SalaryComponentFormManageForm
      key={`${mode}:${id ?? "new"}`}
      id={id}
      pageTitle={pageTitle}
      isViewMode={isViewMode}
      isEditMode={isEditMode}
      initialFormData={initialFormData}
    />
  );
}

function SalaryComponentFormManageForm({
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
  initialFormData: SalaryComponentFormData;
}) {
  const router = useRouter();
  const [formData, setFormData] = useState<SalaryComponentFormData>(initialFormData);

  const updateForm = <K extends keyof SalaryComponentFormData>(key: K, value: SalaryComponentFormData[K]) => {
    setFormData((previous) => ({ ...previous, [key]: value }));
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    if (isViewMode) {
      router.back();
      return;
    }

    console.log(isEditMode ? "Updating Salary Component:" : "Creating Salary Component:", { id, ...formData });
    router.push("/hr/salarycomponent");
  };

  return (
    <form onSubmit={handleSubmit} className="min-h-screen bg-white px-10 pb-36 font-sans">
      <div className="sticky left-0 right-0 top-0 z-10 mx-auto flex items-center justify-between bg-white py-10">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">{pageTitle}</h1>
          <p className="text-xs font-medium text-slate-500">HR Management · Salary Component</p>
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
                <Banknote size={18} />
              </div>
              <div>
                <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Salary Component Information</h3>
                <p className="text-xs text-slate-500">Set salary component type, calculation method and amount.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <label className={labelClasses}>Name *</label>
                <input
                  type="text"
                  disabled={isViewMode}
                  required
                  className={inputClasses}
                  placeholder="Basic Salary"
                  value={formData.name}
                  onChange={(event) => updateForm("name", event.target.value)}
                />
              </div>
              <div>
                <label className={labelClasses}>Type *</label>
                <SelectField
                  disabled={isViewMode}
                  required
                  value={formData.type}
                  onChange={(value) => updateForm("type", value)}
                  options={hrSelectOptions.salaryComponentTypes}
                  placeholder="Select Type"
                />
              </div>
              <div>
                <label className={labelClasses}>Calculation Method *</label>
                <SelectField
                  disabled={isViewMode}
                  required
                  value={formData.calculationMethod}
                  onChange={(value) => updateForm("calculationMethod", value)}
                  options={hrSelectOptions.calculationMethods}
                  placeholder="Select Method"
                />
              </div>
              <div>
                <label className={labelClasses}>Amount *</label>
                <input
                  type="number"
                  disabled={isViewMode}
                  required
                  className={inputClasses}
                  placeholder="0"
                  value={formData.amount}
                  onChange={(event) => updateForm("amount", event.target.value)}
                />
              </div>
              <div className="md:col-span-2">
                <label className={labelClasses}>Description</label>
                <textarea
                  disabled={isViewMode}
                  rows={4}
                  className={`${inputClasses} resize-none`}
                  value={formData.description}
                  onChange={(event) => updateForm("description", event.target.value)}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
            <div className="mb-3 flex items-center gap-2">
              <Banknote size={18} className="text-accent-blue" />
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Salary Component Setup</h3>
            </div>
            <p className="text-xs leading-relaxed text-slate-500">Set salary component type, calculation method and amount.</p>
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
  options: Array<{ value: string; label: string; meta?: string }>;
  placeholder: string;
}) {
  return (
    <div className="relative">
      <select
        disabled={disabled}
        required={required}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={`${inputClasses} appearance-none pr-10`}
      >
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}{option.meta ? ` — ${option.meta}` : ""}
          </option>
        ))}
      </select>
      <ChevronDown size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
    </div>
  );
}

