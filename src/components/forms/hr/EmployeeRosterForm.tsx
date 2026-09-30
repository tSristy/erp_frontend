"use client";
import SearchableSelect from "@/components/ui/SearchableSelect";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, ChevronDown, Save, Undo2 } from "lucide-react";
import type { EmployeeRosterFormData } from "@/types/hr/employee-roster";
import type { HrFormMode, HrSelectOption } from "@/types/hr/hr";
import { fetchEmployeeOptions } from "@/services/hr/employee-service";
import { fetchShiftOptions } from "@/services/hr/shift-service";
import { buildEmployeeRosterPayload, createEmployeeRoster, emptyEmployeeRosterFormData, getEmployeeRosterById, updateEmployeeRoster } from "@/services/hr/employee-roster-service";

type Props = {
  mode?: HrFormMode;
  id?: string | null;
};

const inputClasses =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";

const labelClasses =
  "mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500";

export default function EmployeeRosterForm({
  mode = "create",
  id = null,
}: Props) {
  const router = useRouter();
  const isViewMode = mode === "view",
    isEditMode = mode === "edit";

  const [formData, setFormData] = useState<EmployeeRosterFormData>({
    ...emptyEmployeeRosterFormData,
  });
  const [employeeOptions, setEmployeeOptions] = useState<HrSelectOption[]>([]),
    [shiftOptions, setShiftOptions] = useState<HrSelectOption[]>([]);
  const [loading, setLoading] = useState(isEditMode || isViewMode),
    [saving, setSaving] = useState(false),
    [errorMessage, setErrorMessage] = useState(""),
    [lookupError, setLookupError] = useState("");

  const pageTitle = useMemo(
    () =>
      isViewMode
        ? "View Employee Roster"
        : isEditMode
          ? "Edit Employee Roster"
          : "Create New Employee Roster",
    [isEditMode, isViewMode]
  );

  useEffect(() => {
    let cancelled = false;

    (async () => {
      if (!isEditMode && !isViewMode) {
        setLoading(false);
        return;
      }

      if (!id) {
        setErrorMessage("Employee roster ID is required to load this record.");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setErrorMessage("");

        const record = await getEmployeeRosterById(id);

        if (!cancelled) setFormData(record);
      } catch (error) {
        if (!cancelled)
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Failed to load employee roster."
          );
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [id, isEditMode, isViewMode]);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const [e, s] = await Promise.allSettled([
        fetchEmployeeOptions(),
        fetchShiftOptions(),
      ]);

      if (cancelled) return;

      setEmployeeOptions(e.status === "fulfilled" ? e.value : []);
      setShiftOptions(s.status === "fulfilled" ? s.value : []);

      const errors = [
        e.status === "rejected"
          ? e.reason instanceof Error
            ? e.reason.message
            : "Failed to load employees."
          : "",
        s.status === "rejected"
          ? s.reason instanceof Error
            ? s.reason.message
            : "Failed to load shifts."
          : "",
      ].filter(Boolean);

      setLookupError(errors.join(" "));
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const employees = useMemo(
    () => resolveSavedOption(employeeOptions, formData.employeeId, "Employee"),
    [employeeOptions, formData.employeeId]
  );

  const shifts = useMemo(
    () => resolveSavedOption(shiftOptions, formData.shiftId, "Shift"),
    [shiftOptions, formData.shiftId]
  );

  const updateForm = <K extends keyof EmployeeRosterFormData>(
    key: K,
    value: EmployeeRosterFormData[K]
  ) => setFormData((p) => ({ ...p, [key]: value }));

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (isViewMode) {
      router.back();
      return;
    }

    try {
      setSaving(true);
      setErrorMessage("");

      const payload = buildEmployeeRosterPayload(formData);

      if (isEditMode) {
        if (!id)
          throw new Error(
            "Employee roster ID is required to update this record."
          );

        await updateEmployeeRoster(id, payload);
      } else await createEmployeeRoster(payload);

      router.push("/hr/employeeroster");
      router.refresh();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Failed to save employee roster."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading)
    return (
      <div className="min-h-screen bg-white p-10 font-sans">
        <div className="animate-pulse py-20 text-center text-sm text-slate-400">
          Loading employee roster...
        </div>
      </div>
    );

  return (
    <form
      onSubmit={handleSubmit}
      className="min-h-screen bg-white px-10 pb-36 font-sans"
    >
      <div className="sticky left-0 right-0 top-0 z-10 mx-auto flex items-center justify-between bg-white py-10">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            {pageTitle}
          </h1>
          <p className="text-xs font-medium text-slate-500">
            HR Management · Employee Roster
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="flex items-center gap-2 rounded-lg px-5 py-2 text-xs font-bold uppercase text-slate-500 hover:bg-slate-50 hover:cursor-pointer"
          >
            <Undo2 size={16} />
            {isViewMode ? "Back" : "Discard"}
          </button>

          {!isViewMode && (
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white disabled:opacity-60 hover:cursor-pointer"
            >
              <Save size={16} />
              {saving ? "Saving..." : isEditMode ? "Update now" : "Save now"}
            </button>
          )}
        </div>
      </div>

      {errorMessage && (
        <div className="mx-auto mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
          {errorMessage}
        </div>
      )}

      {lookupError && (
        <div className="mx-auto mb-6 rounded-xl border border-amber-100 bg-amber-50 px-4 py-3 text-sm text-amber-700">
          Lookup: {lookupError}
        </div>
      )}

      <div className="mx-auto grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm">
            <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
              <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
                <CalendarDays size={18} />
              </div>

              <div>
                <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                  Employee Roster Information
                </h3>
                <p className="text-xs text-slate-500">
                  Assign employee duty date and backend shift.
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
                  onChange={(v) => updateForm("employeeId", v)}
                  searchable
                  options={employees}
                  placeholder="Select Employee"
                />
              </div>

              <div>
                <label className={labelClasses}>Duty Date *</label>
                <input
                  type="date"
                  disabled={isViewMode || saving}
                  required
                  className={inputClasses}
                  value={formData.dutyDate}
                  onChange={(e) => updateForm("dutyDate", e.target.value)}
                />
              </div>

              <div>
                <label className={labelClasses}>Shift *</label>
                <SelectField
                  disabled={isViewMode || saving}
                  required
                  value={formData.shiftId}
                  onChange={(v) => updateForm("shiftId", v)}
                  searchable
                  options={shifts}
                  placeholder="Select Shift"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center gap-2">
              <CalendarDays size={18} className="text-accent-blue" />
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                Roster Flags
              </h3>
            </div>

            <div className="space-y-3">
              <Flag
                label="Holiday"
                disabled={isViewMode || saving}
                checked={formData.holiday}
                onChange={(v) => updateForm("holiday", v)}
              />

              <Flag
                label="Weekly Off"
                disabled={isViewMode || saving}
                checked={formData.weeklyOff}
                onChange={(v) => updateForm("weeklyOff", v)}
              />
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}

function resolveSavedOption(
  options: HrSelectOption[],
  value: string,
  label: string
): HrSelectOption[] {
  return !value || options.some((o) => o.value === value)
    ? options
    : [
      {
        value,
        label: `${label} #${value}`,
        meta: "Saved backend relation",
      },
      ...options,
    ];
}

function Flag({
  label,
  disabled,
  checked,
  onChange,
}: {
  label: string;
  disabled?: boolean;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-4">
      <span className="text-xs font-bold uppercase tracking-tighter text-slate-700">
        {label}
      </span>

      <input
        type="checkbox"
        disabled={disabled}
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-5 w-5 rounded-md border-slate-300 accent-accent-blue"
      />
    </label>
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
          onChange={(e) => onChange(e.target.value)}
          className={`${inputClasses} appearance-none pr-10`}
        >
          <option value="">{placeholder}</option>

          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
              {o.meta ? ` — ${o.meta}` : ""}
            </option>
          ))}
        </SearchableSelect>
      ) : (
        <select
          disabled={disabled}
          required={required}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={`${inputClasses} appearance-none pr-10`}
        >
          <option value="">{placeholder}</option>

          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
              {o.meta ? ` — ${o.meta}` : ""}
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