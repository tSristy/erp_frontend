"use client";
import SearchableSelect from "@/components/ui/SearchableSelect";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarCheck, ChevronDown, Save, Undo2 } from "lucide-react";
import type { LeaveApplicationFormData } from "@/types/hr/leave-application";
import type { HrFormMode, HrSelectOption } from "@/types/hr/hr";
import { fetchEmployeeOptions } from "@/services/hr/employee-service";
import { fetchLeaveTypeOptions } from "@/services/hr/leave-type-service";
import { hrSelectOptions } from "@/services/hr/hr-service";
import { buildLeaveApplicationPayload, calculateInclusiveLeaveDays, createLeaveApplication, emptyLeaveApplicationFormData, getLeaveApplicationById, updateLeaveApplication } from "@/services/hr/leave-application-service";

type Props = {
  mode?: HrFormMode;
  id?: string | null;
};

const inputClasses =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";

const labelClasses =
  "mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500";

export default function LeaveApplicationForm({
  mode = "create",
  id = null,
}: Props) {
  const router = useRouter();
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";

  const [formData, setFormData] = useState<LeaveApplicationFormData>({
    ...emptyLeaveApplicationFormData,
  });
  const [employeeOptions, setEmployeeOptions] = useState<HrSelectOption[]>([]);
  const [leaveTypeOptions, setLeaveTypeOptions] = useState<HrSelectOption[]>([]);
  const [loading, setLoading] = useState(isEditMode || isViewMode);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [lookupError, setLookupError] = useState("");

  const pageTitle = useMemo(() => {
    if (isViewMode) return "View Leave Application";
    if (isEditMode) return "Edit Leave Application";
    return "Create New Leave Application";
  }, [isEditMode, isViewMode]);

  useEffect(() => {
    let cancelled = false;

    async function loadRecord() {
      if (!isEditMode && !isViewMode) {
        setLoading(false);
        return;
      }

      if (!id) {
        setErrorMessage("Leave application ID is required.");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const data = await getLeaveApplicationById(id);

        if (!cancelled) {
          setFormData(data);
        }
      } catch (error) {
        if (!cancelled) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Failed to load leave application.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadRecord();

    return () => {
      cancelled = true;
    };
  }, [id, isEditMode, isViewMode]);

  useEffect(() => {
    let cancelled = false;

    async function loadLookups() {
      const [employees, leaveTypes] = await Promise.allSettled([
        fetchEmployeeOptions(),
        fetchLeaveTypeOptions(),
      ]);

      if (cancelled) return;

      if (employees.status === "fulfilled") {
        setEmployeeOptions(employees.value);
      }

      if (leaveTypes.status === "fulfilled") {
        setLeaveTypeOptions(leaveTypes.value);
      }

      const errors = [employees, leaveTypes].filter(
        (result) => result.status === "rejected",
      ) as PromiseRejectedResult[];

      if (errors.length) {
        setLookupError(
          errors
            .map((result) =>
              result.reason instanceof Error
                ? result.reason.message
                : "Lookup failed.",
            )
            .join(" "),
        );
      }
    }

    void loadLookups();

    return () => {
      cancelled = true;
    };
  }, []);

  const resolvedEmployeeOptions = useMemo(
    () => withSavedOption(employeeOptions, formData.employeeId, "Employee"),
    [employeeOptions, formData.employeeId],
  );

  const resolvedLeaveTypeOptions = useMemo(
    () =>
      withSavedOption(leaveTypeOptions, formData.leaveTypeId, "Leave Type"),
    [leaveTypeOptions, formData.leaveTypeId],
  );

  const updateForm = <K extends keyof LeaveApplicationFormData>(
    key: K,
    value: LeaveApplicationFormData[K],
  ) => {
    setFormData((previous) => ({
      ...previous,
      [key]: value,
    }));
  };

  const updateDateRange = (
    key: "fromDate" | "toDate",
    value: string,
  ) => {
    setFormData((previous) => {
      const fromDate = key === "fromDate" ? value : previous.fromDate;
      const toDate = key === "toDate" ? value : previous.toDate;
      const days = calculateInclusiveLeaveDays(fromDate, toDate);

      return {
        ...previous,
        [key]: value,
        days: String(days),
      };
    });
  };

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();

    if (isViewMode) {
      router.back();
      return;
    }

    try {
      setSaving(true);
      setErrorMessage("");

      const payload = buildLeaveApplicationPayload(formData);

      if (isEditMode) {
        if (!id) {
          throw new Error("Leave application ID is required.");
        }

        await updateLeaveApplication(id, payload);
      } else {
        await createLeaveApplication(payload);
      }

      router.push("/hr/leaveapplication");
      router.refresh();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Failed to save leave application.",
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-white p-10 text-sm text-slate-400">
        Synchronizing with server...
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="min-h-screen bg-white px-10 pb-36 font-sans"
    >
      <Header
        title={pageTitle}
        subtitle="HR Management · Leave Application"
        isViewMode={isViewMode}
        isEditMode={isEditMode}
        saving={saving}
        onBack={() => router.back()}
      />

      {(errorMessage || lookupError) && (
        <div className="mx-auto mb-6 space-y-3">
          {errorMessage && <Alert tone="error">{errorMessage}</Alert>}
          {lookupError && (
            <Alert tone="warning">Lookup: {lookupError}</Alert>
          )}
        </div>
      )}

      <div className="mx-auto grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
            <SectionHeader
              title="Leave Application Information"
              text="Set employee leave request, date range, days, reason and status."
            />

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <Field label="Employee *">
                <SelectField
                  disabled={isViewMode || saving}
                  required
                  value={formData.employeeId}
                  onChange={(value) => updateForm("employeeId", value)}
                  searchable
                  options={resolvedEmployeeOptions}
                  placeholder="Select Employee"
                />
              </Field>

              <Field label="Leave Type *">
                <SelectField
                  disabled={isViewMode || saving}
                  required
                  value={formData.leaveTypeId}
                  onChange={(value) => updateForm("leaveTypeId", value)}
                  searchable
                  options={resolvedLeaveTypeOptions}
                  placeholder="Select Leave Type"
                />
              </Field>

              <Field label="From Date *">
                <input
                  type="date"
                  disabled={isViewMode || saving}
                  required
                  className={inputClasses}
                  value={formData.fromDate}
                  onChange={(event) =>
                    updateDateRange("fromDate", event.target.value)
                  }
                />
              </Field>

              <Field label="To Date *">
                <input
                  type="date"
                  min={formData.fromDate || undefined}
                  disabled={isViewMode || saving}
                  required
                  className={inputClasses}
                  value={formData.toDate}
                  onChange={(event) =>
                    updateDateRange("toDate", event.target.value)
                  }
                />
              </Field>

              <Field label="Days *">
                <input
                  type="number"
                  min="0"
                  readOnly
                  aria-readonly="true"
                  className={`${inputClasses} bg-slate-50`}
                  value={formData.days}
                />
                <p className="mt-1.5 text-xs text-slate-400">
                  Calculated automatically from the selected dates, inclusive.
                </p>
              </Field>

              <Field label="Status *">
                <SelectField
                  disabled={true}
                  required
                  value={formData.status}
                  onChange={(value) => updateForm("status", value)}
                  options={hrSelectOptions.leaveApplicationStatuses}
                  placeholder="Select Status"
                />
                <p className="mt-1.5 text-xs text-slate-400">
                  Status is managed automatically via the approval workflow.
                </p>
              </Field>

              <div className="md:col-span-2">
                <Field label="Reason">
                  <textarea
                    rows={4}
                    disabled={isViewMode || saving}
                    className={`${inputClasses} resize-none`}
                    value={formData.reason}
                    onChange={(event) =>
                      updateForm("reason", event.target.value)
                    }
                  />
                </Field>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-4">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <div className="mb-3 flex items-center gap-2">
              <CalendarCheck size={18} className="text-accent-blue" />
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                Leave Setup
              </h3>
            </div>
            <p className="text-xs leading-relaxed text-slate-500">
              Employee and Leave Type options are loaded from real backend APIs.
              Leave days are calculated automatically from the selected date range.
            </p>
          </div>
        </div>
      </div>
    </form>
  );
}

function withSavedOption(
  options: HrSelectOption[],
  value: string,
  label: string,
): HrSelectOption[] {
  if (!value || options.some((option) => option.value === value)) {
    return options;
  }

  return [
    {
      value,
      label: `${label} #${value}`,
      meta: "Saved backend relation",
    },
    ...options,
  ];
}

function Header({
  title,
  subtitle,
  isViewMode,
  isEditMode,
  saving,
  onBack,
}: {
  title: string;
  subtitle: string;
  isViewMode: boolean;
  isEditMode: boolean;
  saving: boolean;
  onBack: () => void;
}) {
  return (
    <div className="sticky left-0 right-0 top-0 z-10 mx-auto flex items-center justify-between bg-white py-10">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900">
          {title}
        </h1>
        <p className="text-xs font-medium text-slate-500">{subtitle}</p>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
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
  );
}

function SectionHeader({
  title,
  text,
}: {
  title: string;
  text: string;
}) {
  return (
    <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
      <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
        <CalendarCheck size={18} />
      </div>
      <div>
        <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
          {title}
        </h3>
        <p className="text-xs text-slate-500">{text}</p>
      </div>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className={labelClasses}>{label}</label>
      {children}
    </div>
  );
}

function Alert({
  tone,
  children,
}: {
  tone: "error" | "warning";
  children: React.ReactNode;
}) {
  return (
    <div
      className={
        tone === "error"
          ? "rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600"
          : "rounded-xl border border-amber-100 bg-amber-50 px-4 py-3 text-sm text-amber-700"
      }
    >
      {children}
    </div>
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
