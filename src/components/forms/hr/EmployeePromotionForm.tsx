"use client";
import SearchableSelect from "@/components/ui/SearchableSelect";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { BadgeCheck, ChevronDown, Printer, Save, Undo2 } from "lucide-react";
import type { EmployeePromotionFormData } from "@/types/hr/employee-promotion";
import type { HrFormMode, HrSelectOption } from "@/types/hr/hr";
import { fetchEmployeeOptions } from "@/services/hr/employee-service";
import { fetchDesignationOptions } from "@/services/hr/designation-service";
import { buildEmployeePromotionPayload, createEmployeePromotion, emptyEmployeePromotionFormData, getEmployeePromotionById, updateEmployeePromotion } from "@/services/hr/employee-promotion-service";

type Props = {
  mode?: HrFormMode;
  id?: string | null;
};

const inputClasses =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";

const labelClasses =
  "mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500";

export default function EmployeePromotionForm({
  mode = "create",
  id = null,
}: Props) {
  const router = useRouter(),
    isViewMode = mode === "view",
    isEditMode = mode === "edit";

  const [formData, setFormData] = useState<EmployeePromotionFormData>({
    ...emptyEmployeePromotionFormData,
  });
  const [employeeOptions, setEmployeeOptions] = useState<HrSelectOption[]>([]),
    [designationOptions, setDesignationOptions] = useState<HrSelectOption[]>(
      []
    );

  const [loading, setLoading] = useState(isEditMode || isViewMode),
    [saving, setSaving] = useState(false),
    [errorMessage, setErrorMessage] = useState(""),
    [lookupError, setLookupError] = useState("");

  const pageTitle = useMemo(
    () =>
      isViewMode
        ? "View Employee Promotion"
        : isEditMode
          ? "Edit Employee Promotion"
          : "Create New Employee Promotion",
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
          "Employee promotion ID is required to load this record."
        );
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const r = await getEmployeePromotionById(id);

        if (!c) setFormData(r);
      } catch (e) {
        if (!c)
          setErrorMessage(
            e instanceof Error
              ? e.message
              : "Failed to load employee promotion."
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
      const [e, d] = await Promise.allSettled([
        fetchEmployeeOptions(),
        fetchDesignationOptions(),
      ]);

      if (c) return;

      setEmployeeOptions(e.status === "fulfilled" ? e.value : []);
      setDesignationOptions(d.status === "fulfilled" ? d.value : []);

      const errors = [
        e.status === "rejected" ? "employee" : null,
        d.status === "rejected" ? "designation" : null,
      ].filter(Boolean);

      setLookupError(
        errors.length
          ? `Failed to load ${errors.join(" and ")} options.`
          : ""
      );
    })();

    return () => {
      c = true;
    };
  }, []);

  const ensure = (
    opts: HrSelectOption[],
    value: string,
    label: string
  ) =>
    !value || opts.some((o) => o.value === value)
      ? opts
      : [
        {
          value,
          label: `${label} #${value}`,
          meta: "Saved backend relation",
        },
        ...opts,
      ];

  const employees = useMemo(
    () => ensure(employeeOptions, formData.employeeId, "Employee"),
    [employeeOptions, formData.employeeId]
  );

  const prev = useMemo(
    () =>
      ensure(
        designationOptions,
        formData.previousDesignationId,
        "Designation"
      ),
    [designationOptions, formData.previousDesignationId]
  );

  const next = useMemo(
    () =>
      ensure(designationOptions, formData.newDesignationId, "Designation"),
    [designationOptions, formData.newDesignationId]
  );

  const update = <K extends keyof EmployeePromotionFormData>(
    k: K,
    v: EmployeePromotionFormData[K]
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

      const p = buildEmployeePromotionPayload(formData);

      if (isEditMode) {
        if (!id)
          throw new Error(
            "Employee promotion ID is required to update this record."
          );

        await updateEmployeePromotion(id, p);
      } else await createEmployeePromotion(p);

      router.push("/hr/employeepromotion");
      router.refresh();
    } catch (e) {
      setErrorMessage(
        e instanceof Error
          ? e.message
          : "Failed to save employee promotion."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading)
    return (
      <div className="min-h-screen bg-white p-10">
        <div className="animate-pulse py-20 text-center text-sm text-slate-400">
          Loading employee promotion...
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
            HR Management · Employee Promotion
          </p>
        </div>

        <div className="flex gap-3">
          {id && (
            <button
              type="button"
              onClick={() => window.open(`/print/hr/employee-promotion/${encodeURIComponent(String(id))}`, "_blank")}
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
              {lookupError}
            </div>
          )}
        </div>
      )}

      <div className="mx-auto grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm">
            <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
              <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
                <BadgeCheck size={18} />
              </div>

              <div>
                <h3 className="text-sm font-bold uppercase text-slate-800">
                  Employee Promotion Information
                </h3>
                <p className="text-xs text-slate-500">
                  Set employee designation transition and promotion date.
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
                  options={employees}
                  placeholder="Select Employee"
                />
              </div>

              <div>
                <label className={labelClasses}>Promotion Date *</label>
                <input
                  type="date"
                  disabled={isViewMode || saving}
                  required
                  className={inputClasses}
                  value={formData.promotionDate}
                  onChange={(e) => update("promotionDate", e.target.value)}
                />
              </div>

              <div>
                <label className={labelClasses}>
                  Previous Designation *
                </label>
                <SelectField
                  disabled={isViewMode || saving}
                  required
                  value={formData.previousDesignationId}
                  onChange={(v) => update("previousDesignationId", v)}
                  searchable
                  options={prev}
                  placeholder="Select Previous Designation"
                />
              </div>

              <div>
                <label className={labelClasses}>New Designation *</label>
                <SelectField
                  disabled={isViewMode || saving}
                  required
                  value={formData.newDesignationId}
                  onChange={(v) => update("newDesignationId", v)}
                  searchable
                  options={next}
                  placeholder="Select New Designation"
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
              <BadgeCheck size={18} className="text-accent-blue" />
              <h3 className="text-sm font-bold uppercase text-slate-800">
                Promotion Setup
              </h3>
            </div>

            <p className="text-xs leading-relaxed text-slate-500">
              Promotion records track employee designation changes with real
              master-data IDs.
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