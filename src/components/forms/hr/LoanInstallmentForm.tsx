"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Banknote,
  ChevronDown,
  Save,
  Undo2,
} from "lucide-react";
import type { LoanInstallmentFormData } from "@/types/hr/loan-installment";
import type { HrFormMode, HrSelectOption } from "@/types/hr/hr";
import { fetchEmployeeLoanOptions } from "@/services/hr/employee-loan-service";
import {
  buildLoanInstallmentPayload,
  createLoanInstallment,
  emptyLoanInstallmentFormData,
  getLoanInstallmentById,
  updateLoanInstallment,
} from "@/services/hr/loan-installment-service";

type LoanInstallmentFormProps = {
  mode?: HrFormMode;
  id?: string | null;
};

const inputClasses =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";

const labelClasses =
  "mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500";

export default function LoanInstallmentForm({
  mode = "create",
  id = null,
}: LoanInstallmentFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";

  const [formData, setFormData] =
    useState<LoanInstallmentFormData>({
      ...emptyLoanInstallmentFormData,
    });
  const [loanOptions, setLoanOptions] = useState<
    HrSelectOption[]
  >([]);
  const [loading, setLoading] = useState(
    isEditMode || isViewMode,
  );
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [lookupError, setLookupError] = useState("");

  const pageTitle = useMemo(() => {
    if (isViewMode) return "View Loan Installment";
    if (isEditMode) return "Edit Loan Installment";
    return "Create New Loan Installment";
  }, [isEditMode, isViewMode]);

  useEffect(() => {
    if (mode !== "create") return;

    const loanId = searchParams.get("loanId")?.trim() ?? "";

    if (!loanId) return;

    setFormData((previous) => ({
      ...previous,
      loanId,
    }));
  }, [mode, searchParams]);

  useEffect(() => {
    let cancelled = false;

    async function loadRecord() {
      if (!isEditMode && !isViewMode) {
        setLoading(false);
        return;
      }

      if (!id) {
        setErrorMessage("Loan installment ID is required.");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const data = await getLoanInstallmentById(id);

        if (!cancelled) {
          setFormData(data);
        }
      } catch (error) {
        if (!cancelled) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Failed to load loan installment.",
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

    async function loadLoans() {
      try {
        const options = await fetchEmployeeLoanOptions();

        if (!cancelled) {
          setLoanOptions(options);
        }
      } catch (error) {
        if (!cancelled) {
          setLookupError(
            error instanceof Error
              ? error.message
              : "Failed to load employee loans.",
          );
        }
      }
    }

    void loadLoans();

    return () => {
      cancelled = true;
    };
  }, []);

  const resolvedLoanOptions = useMemo(
    () =>
      withSavedOption(
        loanOptions,
        formData.loanId,
        "Loan",
      ),
    [loanOptions, formData.loanId],
  );

  const updateForm = <K extends keyof LoanInstallmentFormData>(
    key: K,
    value: LoanInstallmentFormData[K],
  ) => {
    setFormData((previous) => ({
      ...previous,
      [key]: value,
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

      const payload = buildLoanInstallmentPayload(formData);

      if (isEditMode) {
        if (!id) {
          throw new Error("Loan installment ID is required.");
        }

        await updateLoanInstallment(id, payload);
      } else {
        await createLoanInstallment(payload);
      }

      router.push("/hr/loaninstallment");
      router.refresh();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Failed to save loan installment.",
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white p-10">
        <div className="animate-pulse py-20 text-center text-sm text-slate-400">
          Loading loan installment...
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="min-h-screen bg-white px-10 pb-36 font-sans"
    >
      <div className="sticky top-0 z-10 flex items-center justify-between bg-white py-10">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            {pageTitle}
          </h1>
          <p className="text-xs font-medium text-slate-500">
            HR Management · Loan Installment
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="flex items-center gap-2 rounded-lg px-5 py-2 text-xs font-bold uppercase text-slate-500 transition-colors hover:bg-slate-50 hover:cursor-pointer"
          >
            <Undo2 size={16} />
            {isViewMode ? "Back" : "Discard"}
          </button>

          {!isViewMode && (
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white transition-colors hover:bg-blue-700 disabled:opacity-70 hover:cursor-pointer"
            >
              <Save size={16} />
              {saving
                ? "Saving..."
                : isEditMode
                  ? "Update now"
                  : "Save now"}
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
              Employee Loan lookup: {lookupError}
            </div>
          )}
        </div>
      )}

      <div className="mx-auto grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm">
            <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
              <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
                <Banknote size={18} />
              </div>
              <div>
                <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                  Installment Information
                </h3>
                <p className="text-xs text-slate-500">
                  Connect this installment to a persisted Employee Loan
                  record.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <Field label="Employee Loan *">
                <SelectField
                  disabled={isViewMode || saving}
                  required
                  value={formData.loanId}
                  onChange={(value) =>
                    updateForm("loanId", value)
                  }
                  options={resolvedLoanOptions}
                  placeholder="Select Employee Loan"
                />
              </Field>

              <Field label="Due Date *">
                <input
                  type="date"
                  disabled={isViewMode || saving}
                  required
                  className={inputClasses}
                  value={formData.dueDate}
                  onChange={(event) =>
                    updateForm("dueDate", event.target.value)
                  }
                />
              </Field>

              <Field label="Amount *">
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  disabled={isViewMode || saving}
                  required
                  className={inputClasses}
                  value={formData.amount}
                  onChange={(event) =>
                    updateForm("amount", event.target.value)
                  }
                />
              </Field>
            </div>
          </div>
        </div>

        <div className="lg:col-span-4">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <div className="mb-3 flex items-center gap-2">
              <Banknote
                size={18}
                className="text-accent-blue"
              />
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                Installment Relation
              </h3>
            </div>

            <p className="text-xs leading-relaxed text-slate-500">
              Employee Loan options are loaded from the real
              Employee Loan API. The selected Employee Loan relation
              is persisted by its backend loan ID.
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
  if (
    !value ||
    options.some((option) => option.value === value)
  ) {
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

      <ChevronDown
        size={16}
        className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400"
      />
    </div>
  );
}
