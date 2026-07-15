"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeftRight, ChevronDown, Save, Undo2 } from "lucide-react";
import type { EmployeeTransferFormData, HrFormMode } from "@/types/hr/hr";
import { emptyEmployeeTransferFormData, findEmployeeTransferFormData, hrSelectOptions } from "@/services/hr/hr-service";

type EmployeeTransferFormProps = {
  mode?: HrFormMode;
  id?: string | null;
};

const inputClasses =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";

const labelClasses =
  "mb-1.5 ml-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500";

export default function EmployeeTransferForm({ mode = "create", id = null }: EmployeeTransferFormProps) {
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";

  const pageTitle = useMemo(() => {
    if (isViewMode) return "View Employee Transfer";
    if (isEditMode) return "Edit Employee Transfer";
    return "Create New Employee Transfer";
  }, [isEditMode, isViewMode]);

  const initialFormData = useMemo(
    () => (mode === "create" ? { ...emptyEmployeeTransferFormData } : findEmployeeTransferFormData(id)),
    [id, mode],
  );

  return (
    <EmployeeTransferFormManageForm
      key={`${mode}:${id ?? "new"}`}
      id={id}
      pageTitle={pageTitle}
      isViewMode={isViewMode}
      isEditMode={isEditMode}
      initialFormData={initialFormData}
    />
  );
}

function EmployeeTransferFormManageForm({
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
  initialFormData: EmployeeTransferFormData;
}) {
  const router = useRouter();
  const [formData, setFormData] = useState<EmployeeTransferFormData>(initialFormData);

  const updateForm = <K extends keyof EmployeeTransferFormData>(key: K, value: EmployeeTransferFormData[K]) => {
    setFormData((previous) => ({ ...previous, [key]: value }));
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    if (isViewMode) {
      router.back();
      return;
    }

    console.log(isEditMode ? "Updating employee transfer:" : "Creating employee transfer:", { id, ...formData });
    router.push("/hr/employeetransfer");
  };

  return (
    <form onSubmit={handleSubmit} className="min-h-screen bg-white px-10 pb-36 font-sans">
      <div className="sticky left-0 right-0 top-0 z-10 mx-auto flex items-center justify-between bg-white py-10">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">{pageTitle}</h1>
          <p className="text-xs font-medium text-slate-500">HR Management · Employee Transfer</p>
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
                <ArrowLeftRight size={18} />
              </div>
              <div>
                <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Employee Transfer Information</h3>
                <p className="text-xs text-slate-500">Set employee branch, department and transfer date.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <label className={labelClasses}>Employee *</label>
                <SelectField
                  disabled={isViewMode}
                  required
                  value={formData.employee}
                  onChange={(value) => updateForm("employee", value)}
                  options={hrSelectOptions.employees}
                  placeholder="Select Employee"
                />
              </div>

              <div>
                <label className={labelClasses}>Transfer Date *</label>
                <input
                  type="date"
                  disabled={isViewMode}
                  required
                  className={inputClasses}
                  value={formData.transferDate}
                  onChange={(event) => updateForm("transferDate", event.target.value)}
                />
              </div>

              <div>
                <label className={labelClasses}>Previous Branch *</label>
                <SelectField
                  disabled={isViewMode}
                  required
                  value={formData.previousBranch}
                  onChange={(value) => updateForm("previousBranch", value)}
                  options={hrSelectOptions.branches}
                  placeholder="Select Previous Branch"
                />
              </div>

              <div>
                <label className={labelClasses}>New Branch *</label>
                <SelectField
                  disabled={isViewMode}
                  required
                  value={formData.newBranch}
                  onChange={(value) => updateForm("newBranch", value)}
                  options={hrSelectOptions.branches}
                  placeholder="Select New Branch"
                />
              </div>

              <div>
                <label className={labelClasses}>Previous Department *</label>
                <SelectField
                  disabled={isViewMode}
                  required
                  value={formData.previousDepartment}
                  onChange={(value) => updateForm("previousDepartment", value)}
                  options={hrSelectOptions.departments}
                  placeholder="Select Previous Department"
                />
              </div>

              <div>
                <label className={labelClasses}>New Department *</label>
                <SelectField
                  disabled={isViewMode}
                  required
                  value={formData.newDepartment}
                  onChange={(value) => updateForm("newDepartment", value)}
                  options={hrSelectOptions.departments}
                  placeholder="Select New Department"
                />
              </div>

              <div className="md:col-span-2">
                <label className={labelClasses}>Remarks</label>
                <textarea
                  disabled={isViewMode}
                  rows={4}
                  className={`${inputClasses} resize-none`}
                  value={formData.remarks}
                  onChange={(event) => updateForm("remarks", event.target.value)}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
            <div className="mb-3 flex items-center gap-2">
              <ArrowLeftRight size={18} className="text-accent-blue" />
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Transfer Setup</h3>
            </div>
            <p className="text-xs leading-relaxed text-slate-500">
              Transfer records are used to track employee branch and department movement.
            </p>
            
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

