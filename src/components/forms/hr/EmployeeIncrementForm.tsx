"use client";
import SearchableSelect from "@/components/ui/SearchableSelect";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Printer, Save, TrendingUp, Undo2 } from "lucide-react";
import type { EmployeeIncrementFormData } from "@/types/hr/employee-increment";
import type { HrFormMode, HrSelectOption } from "@/types/hr/hr";
import { fetchEmployeeOptions } from "@/services/hr/employee-service";
import { buildEmployeeIncrementPayload, createEmployeeIncrement, emptyEmployeeIncrementFormData, getEmployeeIncrementById, updateEmployeeIncrement } from "@/services/hr/employee-increment-service";

type Props = {
  mode?: HrFormMode;
  id?: string | null;
};

const inputClasses =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";

const labelClasses =
  "mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500";

export default function EmployeeIncrementForm({
  mode = "create",
  id = null,
}: Props) {
  const router = useRouter(),
    isViewMode = mode === "view",
    isEditMode = mode === "edit";

  const [formData, setFormData] = useState<EmployeeIncrementFormData>({
    ...emptyEmployeeIncrementFormData,
  });
  const [employeeOptions, setEmployeeOptions] = useState<HrSelectOption[]>([]);
  const [loading, setLoading] = useState(isEditMode || isViewMode),
    [saving, setSaving] = useState(false),
    [errorMessage, setErrorMessage] = useState(""),
    [lookupError, setLookupError] = useState("");

  const pageTitle = useMemo(
    () =>
      isViewMode
        ? "View Employee Increment"
        : isEditMode
          ? "Edit Employee Increment"
          : "Create New Employee Increment",
    [isEditMode, isViewMode]
  );

  useEffect(() => {
    let c = false;

    (async () => {
      if (!isEditMode && !isViewMode) {
        setLoading(false);
        return;
      }

      if (!id) {
        setErrorMessage(
          "Employee increment ID is required to load this record."
        );
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const r = await getEmployeeIncrementById(id);

        if (!c) setFormData(r);
      } catch (e) {
        if (!c)
          setErrorMessage(
            e instanceof Error
              ? e.message
              : "Failed to load employee increment."
          );
      } finally {
        if (!c) setLoading(false);
      }
    })();

    return () => {
      c = true;
    };
  }, [id, isEditMode, isViewMode]);

  useEffect(() => {
    let c = false;

    (async () => {
      try {
        const o = await fetchEmployeeOptions();

        if (!c) setEmployeeOptions(o);
      } catch (e) {
        if (!c) {
          setEmployeeOptions([]);
          setLookupError(
            e instanceof Error ? e.message : "Failed to load employees."
          );
        }
      }
    })();

    return () => {
      c = true;
    };
  }, []);

  const resolved = useMemo(
    () =>
      !formData.employeeId ||
        employeeOptions.some((o) => o.value === formData.employeeId)
        ? employeeOptions
        : [
          {
            value: formData.employeeId,
            label: `Employee #${formData.employeeId}`,
            meta: "Saved backend relation",
          },
          ...employeeOptions,
        ],
    [employeeOptions, formData.employeeId]
  );

  const update = <K extends keyof EmployeeIncrementFormData>(
    k: K,
    v: EmployeeIncrementFormData[K]
  ) => setFormData((p) => ({ ...p, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isViewMode) {
      router.back();
      return;
    }

    try {
      setSaving(true);
      setErrorMessage("");

      const p = buildEmployeeIncrementPayload(formData);

      if (isEditMode) {
        if (!id)
          throw new Error(
            "Employee increment ID is required to update this record."
          );

        await updateEmployeeIncrement(id, p);
      } else await createEmployeeIncrement(p);

      router.push("/hr/employeeincrement");
      router.refresh();
    } catch (e) {
      setErrorMessage(
        e instanceof Error
          ? e.message
          : "Failed to save employee increment."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading)
    return (
      <div className="min-h-screen bg-white p-10">
        <div className="animate-pulse py-20 text-center text-sm text-slate-400">
          Loading employee increment...
        </div>
      </div>
    );

  return (
    <form
      onSubmit={submit}
      className="min-h-screen bg-white px-10 pb-36 font-sans"
    >
      <div className="sticky top-0 z-10 flex items-center justify-between bg-white py-10">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">
            {pageTitle}
          </h1>
          <p className="text-xs font-medium text-slate-500">
            HR Management · Employee Increment
          </p>
        </div>

        <div className="flex gap-3">
          {id && (
            <button
              type="button"
              onClick={() => window.open(`/print/hr/employee-increment/${encodeURIComponent(String(id))}`, "_blank")}
              className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-5 py-2 text-xs font-bold uppercase text-slate-700 hover:bg-slate-50 hover:cursor-pointer"
            >
              <Printer size={16} />
              Print
            </button>
          )}
          <button
            type="button"
            onClick={() => router.back()}
            className="flex items-center gap-2 rounded-lg px-5 py-2 text-xs font-bold uppercase text-slate-500 hover:cursor-pointer"
          >
            <Undo2 size={16} />
            {isViewMode ? "Back" : "Discard"}
          </button>

          {!isViewMode && (
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white disabled:opacity-70 hover:cursor-pointer"
            >
              <Save size={16} />
              {saving ? "Saving..." : isEditMode ? "Update now" : "Save now"}
            </button>
          )}
        </div>
      </div>

      {(errorMessage || lookupError) && (
        <div className="mb-6 space-y-2">
          {errorMessage && (
            <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
              {errorMessage}
            </div>
          )}

          {lookupError && (
            <div className="rounded-xl border border-amber-100 bg-amber-50 px-4 py-3 text-sm text-amber-700">
              Employee lookup: {lookupError}
            </div>
          )}
        </div>
      )}

      <div className="mx-auto grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm">
            <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
              <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
                <TrendingUp size={18} />
              </div>

              <div>
                <h3 className="text-sm font-bold uppercase text-slate-800">
                  Employee Increment Information
                </h3>
                <p className="text-xs text-slate-500">
                  Set salary change and effective date.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <label className={labelClasses}>Employee *</label>
                <SelectField
                  disabled={isViewMode || saving}
                  required
                  value={formData.employeeId}
                  onChange={(v) => update("employeeId", v)}
                  searchable
                  options={resolved}
                  placeholder="Select Employee"
                />
              </div>

              <div>
                <label className={labelClasses}>Previous Salary *</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  disabled={isViewMode || saving}
                  required
                  className={inputClasses}
                  value={formData.previousSalary}
                  onChange={(e) => update("previousSalary", e.target.value)}
                />
              </div>

              <div>
                <label className={labelClasses}>New Salary *</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  disabled={isViewMode || saving}
                  required
                  className={inputClasses}
                  value={formData.newSalary}
                  onChange={(e) => update("newSalary", e.target.value)}
                />
              </div>

              <div>
                <label className={labelClasses}>Increment Date *</label>
                <input
                  type="date"
                  disabled={isViewMode || saving}
                  required
                  className={inputClasses}
                  value={formData.incrementDate}
                  onChange={(e) => update("incrementDate", e.target.value)}
                />
              </div>

              <div className="md:col-span-2">
                <label className={labelClasses}>Remarks</label>
                <textarea
                  disabled={isViewMode || saving}
                  rows={4}
                  className={`${inputClasses} resize-none`}
                  value={formData.remarks}
                  onChange={(e) => update("remarks", e.target.value)}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-4">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <div className="mb-3 flex items-center gap-2">
              <TrendingUp size={18} className="text-accent-blue" />
              <h3 className="text-sm font-bold uppercase text-slate-800">
                Increment Setup
              </h3>
            </div>

            <p className="text-xs leading-relaxed text-slate-500">
              Increment records track employee salary changes over time.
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

  searchable,
}: {
  disabled?: boolean;
  required?: boolean;
  value: string;
  onChange: (value: string) => void;
  options: HrSelectOption[];
  placeholder: string;
  searchable?: boolean;
}) {
  return (
    <div className="relative">
      {searchable ? (
        <SearchableSelect
          disabled={disabled}
          required={required}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={`${inputClasses} appearance-none pr-10`}
        >
          <option value="">{placeholder}</option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
              {option.meta ? ` — ${option.meta}` : ""}
            </option>
          ))}
        </SearchableSelect>
      ) : (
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
              {option.label}
              {option.meta ? ` — ${option.meta}` : ""}
            </option>
          ))}
        </select>
      )}

      <ChevronDown
        size={16}
        className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400"
      />
    </div>
  );
}