"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, ChevronDown, Save, Undo2 } from "lucide-react";
import type { HolidayFormData, HrFormMode } from "@/types/hr/hr";
import { emptyHolidayFormData, findHolidayFormData, hrSelectOptions } from "@/services/hr/hr-service";

type HolidayFormProps = {
  mode?: HrFormMode;
  id?: string | null;
};

const inputClasses =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";

const labelClasses =
  "mb-1.5 ml-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500";

export default function HolidayForm({ mode = "create", id = null }: HolidayFormProps) {
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";

  const pageTitle = useMemo(() => {
    if (isViewMode) return "View Holiday";
    if (isEditMode) return "Edit Holiday";
    return "Create New Holiday";
  }, [isEditMode, isViewMode]);

  const initialFormData = useMemo(
    () => (mode === "create" ? { ...emptyHolidayFormData } : findHolidayFormData(id)),
    [id, mode],
  );

  return (
    <HolidayFormManageForm
      key={`${mode}:${id ?? "new"}`}
      id={id}
      pageTitle={pageTitle}
      isViewMode={isViewMode}
      isEditMode={isEditMode}
      initialFormData={initialFormData}
    />
  );
}

function HolidayFormManageForm({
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
  initialFormData: HolidayFormData;
}) {
  const router = useRouter();
  const [formData, setFormData] = useState<HolidayFormData>(initialFormData);

  const updateForm = <K extends keyof HolidayFormData>(key: K, value: HolidayFormData[K]) => {
    setFormData((previous) => ({ ...previous, [key]: value }));
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    if (isViewMode) {
      router.back();
      return;
    }

    console.log(isEditMode ? "Updating holiday:" : "Creating holiday:", { id, ...formData });
    router.push("/hr/holiday");
  };

  return (
    <form onSubmit={handleSubmit} className="min-h-screen bg-white px-10 pb-36 font-sans">
      <div className="sticky left-0 right-0 top-0 z-10 mx-auto flex items-center justify-between bg-white py-10">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">{pageTitle}</h1>
          <p className="text-xs font-medium text-slate-500">HR Management · Holiday</p>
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
                <CalendarDays size={18} />
              </div>
              <div>
                <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Holiday Information</h3>
                <p className="text-xs text-slate-500">Set holiday code, name, type and date range.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <label className={labelClasses}>Code *</label>
                <input
                  type="text"
                  disabled={isViewMode}
                  required
                  className={inputClasses}
                  placeholder="HOL-EID-26"
                  value={formData.code}
                  onChange={(event) => updateForm("code", event.target.value)}
                />
              </div>
              <div>
                <label className={labelClasses}>Name *</label>
                <input
                  type="text"
                  disabled={isViewMode}
                  required
                  className={inputClasses}
                  placeholder="Eid Holiday"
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
                  options={hrSelectOptions.holidayTypes}
                  placeholder="Select Holiday Type"
                />
              </div>
              <div>
                <label className={labelClasses}>From Date *</label>
                <input
                  type="date"
                  disabled={isViewMode}
                  required
                  className={inputClasses}
                  placeholder=""
                  value={formData.fromDate}
                  onChange={(event) => updateForm("fromDate", event.target.value)}
                />
              </div>
              <div>
                <label className={labelClasses}>To Date *</label>
                <input
                  type="date"
                  disabled={isViewMode}
                  required
                  className={inputClasses}
                  placeholder=""
                  value={formData.toDate}
                  onChange={(event) => updateForm("toDate", event.target.value)}
                />
              </div>

            </div>
          </div>
        </div>

        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
            <div className="mb-3 flex items-center gap-2">
              <CalendarDays size={18} className="text-accent-blue" />
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Holiday Setup</h3>
            </div>
            <p className="text-xs leading-relaxed text-slate-500">Holiday records define non-working calendar days for HR attendance and leave planning.</p>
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

