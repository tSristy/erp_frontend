"use client";
import SearchableSelect from "@/components/ui/SearchableSelect";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeftRight, ChevronDown, Printer, Save, Undo2 } from "lucide-react";
import type { EmployeeTransferFormData } from "@/types/hr/employee-transfer";
import type { HrFormMode, HrSelectOption } from "@/types/hr/hr";
import { fetchEmployeeOptions } from "@/services/hr/employee-service";
import { fetchBranchOptions } from "@/services/organizations/branch-service";
import { fetchDepartmentOptions } from "@/services/hr/department-service";
import { buildEmployeeTransferPayload, createEmployeeTransfer, emptyEmployeeTransferFormData, getEmployeeTransferById, updateEmployeeTransfer } from "@/services/hr/employee-transfer-service";

type Props = {
  mode?: HrFormMode;
  id?: string | null;
};

const inputClasses =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";

const labelClasses =
  "mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500";

export default function EmployeeTransferForm({
  mode = "create",
  id = null,
}: Props) {
  const router = useRouter();
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";

  const [formData, setFormData] = useState<EmployeeTransferFormData>({
    ...emptyEmployeeTransferFormData,
  });

  const [employeeOptions, setEmployeeOptions] = useState<HrSelectOption[]>([]);
  const [branchOptions, setBranchOptions] = useState<HrSelectOption[]>([]);
  const [departmentOptions, setDepartmentOptions] = useState<HrSelectOption[]>(
    []
  );

  const [loading, setLoading] = useState(isEditMode || isViewMode);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [lookupError, setLookupError] = useState("");

  const pageTitle = useMemo(
    () =>
      isViewMode
        ? "View Employee Transfer"
        : isEditMode
          ? "Edit Employee Transfer"
          : "Create New Employee Transfer",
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
        setErrorMessage(
          "Employee transfer ID is required to load this record."
        );
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setErrorMessage("");

        const record = await getEmployeeTransferById(id);

        if (!cancelled) setFormData(record);
      } catch (error) {
        if (!cancelled)
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Failed to load employee transfer."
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
      const [e, b, d] = await Promise.allSettled([
        fetchEmployeeOptions(),
        fetchBranchOptions(),
        fetchDepartmentOptions(),
      ]);

      if (cancelled) return;

      setEmployeeOptions(e.status === "fulfilled" ? e.value : []);
      setBranchOptions(b.status === "fulfilled" ? b.value : []);
      setDepartmentOptions(d.status === "fulfilled" ? d.value : []);

      const errors = [
        e.status === "rejected"
          ? e.reason instanceof Error
            ? e.reason.message
            : "Failed to load employees."
          : "",
        b.status === "rejected"
          ? b.reason instanceof Error
            ? b.reason.message
            : "Failed to load branches."
          : "",
        d.status === "rejected"
          ? d.reason instanceof Error
            ? d.reason.message
            : "Failed to load departments."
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

  const previousBranches = useMemo(
    () =>
      resolveSavedOption(
        branchOptions,
        formData.previousBranchId,
        "Branch"
      ),
    [branchOptions, formData.previousBranchId]
  );

  const newBranches = useMemo(
    () => resolveSavedOption(branchOptions, formData.newBranchId, "Branch"),
    [branchOptions, formData.newBranchId]
  );

  const previousDepartments = useMemo(
    () =>
      resolveSavedOption(
        departmentOptions,
        formData.previousDepartmentId,
        "Department"
      ),
    [departmentOptions, formData.previousDepartmentId]
  );

  const newDepartments = useMemo(
    () =>
      resolveSavedOption(
        departmentOptions,
        formData.newDepartmentId,
        "Department"
      ),
    [departmentOptions, formData.newDepartmentId]
  );

  const updateForm = <K extends keyof EmployeeTransferFormData>(
    key: K,
    value: EmployeeTransferFormData[K]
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

      const payload = buildEmployeeTransferPayload(formData);

      if (isEditMode) {
        if (!id)
          throw new Error(
            "Employee transfer ID is required to update this record."
          );

        await updateEmployeeTransfer(id, payload);
      } else await createEmployeeTransfer(payload);

      router.push("/hr/employeetransfer");
      router.refresh();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Failed to save employee transfer."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading)
    return (
      <div className="min-h-screen bg-white p-10 font-sans">
        <div className="animate-pulse py-20 text-center text-sm text-slate-400">
          Loading employee transfer...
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
            HR Management · Employee Transfer
          </p>
        </div>

        <div className="flex items-center gap-3">
          {id && (
            <button
              type="button"
              onClick={() => window.open(`/print/hr/employee-transfer/${encodeURIComponent(String(id))}`, "_blank")}
              className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-5 py-2 text-xs font-bold uppercase text-slate-700 hover:bg-slate-50 hover:cursor-pointer"
            >
              <Printer size={16} />
              Print
            </button>
          )}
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
                <ArrowLeftRight size={18} />
              </div>

              <div>
                <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                  Employee Transfer Information
                </h3>
                <p className="text-xs text-slate-500">
                  Store employee, branch and department movement by backend IDs.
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
                <label className={labelClasses}>Transfer Date *</label>
                <input
                  type="date"
                  disabled={isViewMode || saving}
                  required
                  className={inputClasses}
                  value={formData.transferDate}
                  onChange={(e) => updateForm("transferDate", e.target.value)}
                />
              </div>

              <div>
                <label className={labelClasses}>Previous Branch *</label>
                <SelectField
                  disabled={isViewMode || saving}
                  required
                  value={formData.previousBranchId}
                  onChange={(v) => updateForm("previousBranchId", v)}
                  searchable
                  options={previousBranches}
                  placeholder="Select Previous Branch"
                />
              </div>

              <div>
                <label className={labelClasses}>New Branch *</label>
                <SelectField
                  disabled={isViewMode || saving}
                  required
                  value={formData.newBranchId}
                  onChange={(v) => updateForm("newBranchId", v)}
                  searchable
                  options={newBranches}
                  placeholder="Select New Branch"
                />
              </div>

              <div>
                <label className={labelClasses}>Previous Department *</label>
                <SelectField
                  disabled={isViewMode || saving}
                  required
                  value={formData.previousDepartmentId}
                  onChange={(v) => updateForm("previousDepartmentId", v)}
                  searchable
                  options={previousDepartments}
                  placeholder="Select Previous Department"
                />
              </div>

              <div>
                <label className={labelClasses}>New Department *</label>
                <SelectField
                  disabled={isViewMode || saving}
                  required
                  value={formData.newDepartmentId}
                  onChange={(v) => updateForm("newDepartmentId", v)}
                  searchable
                  options={newDepartments}
                  placeholder="Select New Department"
                />
              </div>

              <div className="md:col-span-2">
                <label className={labelClasses}>Remarks</label>
                <textarea
                  disabled={isViewMode || saving}
                  rows={4}
                  className={`${inputClasses} resize-none`}
                  value={formData.remarks}
                  onChange={(e) => updateForm("remarks", e.target.value)}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <div className="mb-3 flex items-center gap-2">
              <ArrowLeftRight size={18} className="text-accent-blue" />
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                Transfer Setup
              </h3>
            </div>

            <p className="text-xs leading-relaxed text-slate-500">
              Employee, branch and department dropdowns are loaded from the real
              ERP APIs.
            </p>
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