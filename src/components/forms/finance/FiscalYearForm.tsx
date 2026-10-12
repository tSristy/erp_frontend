"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, Plus, Save, Trash2, Undo2 } from "lucide-react";
import type {
  FinanceFormMode,
  FinanceSelectOption,
  FiscalPeriodFormData,
  FiscalYearFormData,
} from "@/types/finance/finance";
import {
  createFiscalPeriodRow,
  emptyFiscalYearFormData,
  financeSelectOptions,
} from "@/services/finance/finance-service";
import {
  getFiscalYearFormDataById,
  saveFiscalYear,
} from "@/services/finance/fiscal-year.service";

type FiscalYearFormProps = {
  mode?: FinanceFormMode;
  id?: string | null;
};

const inputClasses =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";

const labelClasses =
  "mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500";

export default function FiscalYearForm({ mode = "create", id = null }: FiscalYearFormProps) {
  const router = useRouter();
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";

  const [formData, setFormData] = useState<FiscalYearFormData>({
    ...emptyFiscalYearFormData,
    periods: [createFiscalPeriodRow(1)],
  });
  const [loading, setLoading] = useState(isEditMode || isViewMode);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const pageTitle = useMemo(() => {
    if (isViewMode) return "View Fiscal Year";
    if (isEditMode) return "Edit Fiscal Year";
    return "Create New Fiscal Year";
  }, [isEditMode, isViewMode]);

  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      if (!id || (!isEditMode && !isViewMode)) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setErrorMessage("");
        const record = await getFiscalYearFormDataById(id);
        if (!cancelled) {
          setFormData(record);
        }
      } catch (error) {
        console.error("Failed to load fiscal year:", error);
        if (!cancelled) {
          setErrorMessage(error instanceof Error ? error.message : "Failed to load fiscal year");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadData();

    return () => {
      cancelled = true;
    };
  }, [id, isEditMode, isViewMode]);

  const updateForm = <K extends keyof FiscalYearFormData>(key: K, value: FiscalYearFormData[K]) => {
    setFormData((previous) => ({ ...previous, [key]: value }));
  };

  const updatePeriod = <K extends keyof FiscalPeriodFormData>(index: number, key: K, value: FiscalPeriodFormData[K]) => {
    setFormData((previous) => ({
      ...previous,
      periods: previous.periods.map((row, rowIndex) => (rowIndex === index ? { ...row, [key]: value } : row)),
    }));
  };

  const addPeriodRow = () => {
    setFormData((previous) => ({
      ...previous,
      periods: [...previous.periods, createFiscalPeriodRow(previous.periods.length + 1)],
    }));
  };

  const removePeriodRow = (index: number) => {
    setFormData((previous) => ({
      ...previous,
      periods: previous.periods.filter((_, rowIndex) => rowIndex !== index),
    }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (isViewMode) {
      router.back();
      return;
    }

    try {
      setSaving(true);
      setErrorMessage("");
      await saveFiscalYear(formData, id);
      router.push("/finance/fiscal-years");
      router.refresh();
    } catch (error) {
      console.error(isEditMode ? "Failed to update fiscal year:" : "Failed to create fiscal year:", error);
      setErrorMessage(error instanceof Error ? error.message : "Failed to save fiscal year.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white p-10 font-sans">
        <div className="py-5">
          <div className="z-50 h-1 w-full overflow-hidden bg-gray-200">
            <div className="h-full animate-linear-loading bg-blue-100" />
          </div>
          <div className="animate-pulse py-20 text-center text-sm text-slate-400">
            Loading fiscal year...
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="min-h-screen bg-white px-10 pb-36 font-sans">
      <div className="sticky left-0 right-0 top-0 z-10 mx-auto flex items-center justify-between bg-white py-10">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">{pageTitle}</h1>
          <p className="text-xs font-medium text-slate-500">Finance Management · Fiscal Year</p>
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
              disabled={saving}
              className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-70"
            >
              <Save size={16} />
              {saving ? "Saving..." : isEditMode ? "Update now" : "Save now"}
            </button>
          )}
        </div>
      </div>

      {errorMessage && (
        <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
          {errorMessage}
        </div>
      )}

      <div className="mx-auto grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
            <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
              <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
                <CalendarDays size={18} />
              </div>
              <div>
                <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Fiscal Year Information</h3>
                <p className="text-xs text-slate-500">Set fiscal year dates and status.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              <div>
                <label className={labelClasses}>Year Code *</label>
                <input
                  type="text"
                  disabled={isViewMode}
                  required
                  className={inputClasses}
                  placeholder="FY-2026"
                  value={formData.yearCode}
                  onChange={(event) => updateForm("yearCode", event.target.value)}
                />
              </div>

              <div>
                <label className={labelClasses}>Start Date *</label>
                <input
                  type="date"
                  disabled={isViewMode}
                  required
                  className={inputClasses}
                  value={formData.startDate}
                  onChange={(event) => updateForm("startDate", event.target.value)}
                />
              </div>

              <div>
                <label className={labelClasses}>End Date *</label>
                <input
                  type="date"
                  disabled={isViewMode}
                  required
                  className={inputClasses}
                  value={formData.endDate}
                  onChange={(event) => updateForm("endDate", event.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
            <div className="mb-8 flex items-center justify-between gap-4 border-b border-slate-50 pb-4">
              <div className="flex items-center gap-2">
                <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
                  <CalendarDays size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Fiscal Periods</h3>
                  <p className="text-xs text-slate-500">FiscalPeriod rows are managed inside this fiscal year.</p>
                </div>
              </div>
              {!isViewMode && (
                <button
                  type="button"
                  onClick={addPeriodRow}
                  className="flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-xs font-bold uppercase text-slate-600 transition-all hover:bg-slate-50"
                >
                  <Plus size={15} />
                  Add Period
                </button>
              )}
            </div>

            <div className="space-y-3">
              {formData.periods.map((row, index) => (
                <div key={row.id} className="grid grid-cols-1 gap-3 rounded-xl border border-slate-100 bg-slate-50/40 p-4 md:grid-cols-12">
                  <div className="md:col-span-3">
                    <label className={labelClasses}>Period Name</label>
                    <input
                      type="text"
                      disabled={isViewMode}
                      className={inputClasses}
                      value={row.periodName}
                      onChange={(event) => updatePeriod(index, "periodName", event.target.value)}
                    />
                  </div>
                  <div className="md:col-span-3">
                    <label className={labelClasses}>Start Date</label>
                    <input
                      type="date"
                      disabled={isViewMode}
                      className={inputClasses}
                      value={row.startDate}
                      onChange={(event) => updatePeriod(index, "startDate", event.target.value)}
                    />
                  </div>
                  <div className="md:col-span-3">
                    <label className={labelClasses}>End Date</label>
                    <input
                      type="date"
                      disabled={isViewMode}
                      className={inputClasses}
                      value={row.endDate}
                      onChange={(event) => updatePeriod(index, "endDate", event.target.value)}
                    />
                  </div>
                  <div className="md:col-span-2">
                    <SelectField
                      label="Status"
                      disabled={isViewMode}
                      value={row.status}
                      onChange={(value) => updatePeriod(index, "status", value)}
                      options={financeSelectOptions.periodStatuses}
                      placeholder="Status"
                    />
                  </div>
                  <div className="flex items-end md:col-span-1">
                    {!isViewMode && formData.periods.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removePeriodRow(index)}
                        className="erp-delete-icon-button"
                      >
                        <Trash2 size={17} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
            <div className="mb-3 flex items-center gap-2">
              <CalendarDays size={18} className="text-accent-blue" />
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Fiscal Year Setup</h3>
            </div>
            <p className="text-xs leading-relaxed text-slate-500">
              Fiscal year groups financial periods for posting and reporting.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
            <h3 className="mb-4 text-sm font-bold uppercase tracking-tight text-slate-800">Fiscal Flags</h3>
            <div className="space-y-4">
              <label className="flex items-start gap-3 rounded-xl border border-slate-100 p-4 text-sm font-medium text-slate-700">
                <input
                  type="checkbox"
                  disabled={isViewMode}
                  checked={formData.active}
                  onChange={(event) => updateForm("active", event.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-slate-300 text-accent-blue focus:ring-accent-blue"
                />
                <span>
                  Active
                  <span className="block text-xs font-normal text-slate-500">Use this fiscal year for current posting.</span>
                </span>
              </label>

              <label className="flex items-start gap-3 rounded-xl border border-slate-100 p-4 text-sm font-medium text-slate-700">
                <input
                  type="checkbox"
                  disabled={isViewMode}
                  checked={formData.closed}
                  onChange={(event) => updateForm("closed", event.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-slate-300 text-accent-blue focus:ring-accent-blue"
                />
                <span>
                  Closed
                  <span className="block text-xs font-normal text-slate-500">Close this fiscal year after finalization.</span>
                </span>
              </label>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
            <h3 className="mb-4 text-sm font-bold uppercase tracking-tight text-slate-800">Period Summary</h3>
            <div className="rounded-xl bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-900">
              {formData.periods.length} fiscal period{formData.periods.length === 1 ? "" : "s"}
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}

function SelectField({
  label,
  value,
  options,
  disabled,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  options: FinanceSelectOption[];
  disabled: boolean;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  return (
    <div>
      <label className={labelClasses}>{label}</label>
      <select
        disabled={disabled}
        className={inputClasses}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option.value || option.label} value={option.value}>
            {option.label}{option.meta ? ` · ${option.meta}` : ""}
          </option>
        ))}
      </select>
    </div>
  );
}
