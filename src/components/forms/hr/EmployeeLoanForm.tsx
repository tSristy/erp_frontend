"use client";
import SearchableSelect from "@/components/ui/SearchableSelect";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Banknote, ChevronDown, Save, Undo2 } from "lucide-react";
import type { EmployeeLoanFormData } from "@/types/hr/employee-loan";
import type { HrFormMode, HrSelectOption } from "@/types/hr/hr";
import { fetchEmployeeOptions } from "@/services/hr/employee-service";
import { buildEmployeeLoanPayload, createEmployeeLoan, emptyEmployeeLoanFormData, getEmployeeLoanById, updateEmployeeLoan } from "@/services/hr/employee-loan-service";

type EmployeeLoanFormProps = {
  mode?: HrFormMode;
  id?: string | null;
};

const inputClasses =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";

const labelClasses =
  "mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500";

export default function EmployeeLoanForm({
  mode = "create",
  id = null,
}: EmployeeLoanFormProps) {
  const router = useRouter();
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";

  const [formData, setFormData] = useState<EmployeeLoanFormData>({
    ...emptyEmployeeLoanFormData,
  });
  const [employeeOptions, setEmployeeOptions] = useState<
    HrSelectOption[]
  >([]);
  const [loading, setLoading] = useState(
    isEditMode || isViewMode,
  );
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [lookupError, setLookupError] = useState("");

  const pageTitle = useMemo(() => {
    if (isViewMode) return "View Employee Loan";
    if (isEditMode) return "Edit Employee Loan";
    return "Create New Employee Loan";
  }, [isEditMode, isViewMode]);

  useEffect(() => {
    let cancelled = false;

    async function loadRecord() {
      if (!isEditMode && !isViewMode) {
        setLoading(false);
        return;
      }

      if (!id) {
        setErrorMessage("Employee loan ID is required.");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const data = await getEmployeeLoanById(id);

        if (!cancelled) {
          setFormData(data);
        }
      } catch (error) {
        if (!cancelled) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Failed to load employee loan.",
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

    async function loadEmployees() {
      try {
        const options = await fetchEmployeeOptions();

        if (!cancelled) {
          setEmployeeOptions(options);
        }
      } catch (error) {
        if (!cancelled) {
          setLookupError(
            error instanceof Error
              ? error.message
              : "Failed to load employees.",
          );
        }
      }
    }

    void loadEmployees();

    return () => {
      cancelled = true;
    };
  }, []);

  const resolvedEmployeeOptions = useMemo(
    () =>
      withSavedOption(
        employeeOptions,
        formData.employeeId,
        "Employee",
      ),
    [employeeOptions, formData.employeeId],
  );

  const totalLoanAmount = Number(formData.amount) || 0;
  const installmentAmount = Number(formData.installment) || 0;
  const paidMonths = Number(formData.paidMonths) || 0;
  const paidAmount = installmentAmount * paidMonths;
  const remainingAmount = Math.max(
    totalLoanAmount - paidAmount,
    0,
  );

  const updateForm = <K extends keyof EmployeeLoanFormData>(
    key: K,
    value: EmployeeLoanFormData[K],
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

      const payload = buildEmployeeLoanPayload(formData);

      if (isEditMode) {
        if (!id) {
          throw new Error("Employee loan ID is required.");
        }

        await updateEmployeeLoan(id, payload);
      } else {
        await createEmployeeLoan(payload);
      }

      router.push("/hr/employeeloan");
      router.refresh();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Failed to save employee loan.",
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white p-10">
        <div className="animate-pulse py-20 text-center text-sm text-slate-400">
          Loading employee loan...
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
            HR Management · Employee Loan
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="flex items-center gap-2 rounded-lg px-5 py-2 text-xs font-bold uppercase text-slate-500 transition-all hover:bg-slate-50 hover:cursor-pointer"
          >
            <Undo2 size={16} />
            {isViewMode ? "Back" : "Discard"}
          </button>

          {!isViewMode && (
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white transition-all hover:bg-blue-700 disabled:opacity-70 hover:cursor-pointer"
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
                <Banknote size={18} />
              </div>
              <div>
                <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                  Loan Information
                </h3>
                <p className="text-xs text-slate-500">
                  Connect the loan to a persisted Employee record and
                  maintain the recovery terms.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <Field label="Employee *">
                <SelectField
                  disabled={isViewMode || saving}
                  required
                  value={formData.employeeId}
                  onChange={(value) =>
                    updateForm("employeeId", value)
                  }
                  searchable
                  options={resolvedEmployeeOptions}
                  placeholder="Select Employee"
                />
              </Field>

              <Field label="Loan Amount *">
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

              <Field label="Installment Amount">
                <input
                  type="text"
                  disabled={true}
                  className={inputClasses}
                  value={formData.installment || "Auto-calculated"}
                  readOnly
                />
              </Field>

              <Field label="Months *">
                <input
                  type="number"
                  min="1"
                  step="1"
                  disabled={isViewMode || saving || isEditMode}
                  required
                  className={inputClasses}
                  value={formData.months}
                  onChange={(event) =>
                    updateForm("months", event.target.value)
                  }
                />
              </Field>

              <Field label="Paid Months">
                <input
                  type="text"
                  disabled={true}
                  className={inputClasses}
                  value={formData.paidMonths || "0"}
                  readOnly
                />
              </Field>
            </div>
          </div>
        </div>

        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <div className="mb-3 flex items-center gap-2">
              <Banknote
                size={18}
                className="text-accent-blue"
              />
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                Loan Summary
              </h3>
            </div>

            <p className="text-xs leading-relaxed text-slate-500">
              Loan installment records are automatically generated when the loan is created.
              Repayments are deducted during the monthly payroll process.
            </p>

            <div className="mt-6 space-y-3 rounded-xl border border-slate-100 bg-slate-50/50 p-4 text-xs text-slate-600">
              <SummaryRow
                label="Loan Status"
                value={formData.status || "Active"}
              />
              <SummaryRow
                label="Total Loan Amount"
                value={totalLoanAmount}
              />
              <SummaryRow
                label="Paid Amount"
                value={paidAmount}
              />
              <SummaryRow
                label="Remaining Balance"
                value={remainingAmount}
              />
            </div>

            {formData.installments && formData.installments.length > 0 && (
              <div className="mt-6">
                <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">Repayment Schedule</h4>
                <div className="flex max-h-64 flex-col gap-2 overflow-y-auto">
                  {formData.installments.map((inst) => (
                    <div key={inst.id} className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 p-3 text-sm">
                      <div>
                        <p className="font-medium text-slate-900">Installment #{inst.id}</p>
                        <p className="text-xs text-slate-500">Due: {inst.dueDate}</p>
                      </div>
                      <div className="text-right">
                        <div className="font-semibold text-slate-900">{inst.amount}</div>
                        <div className={`text-xs font-bold uppercase ${inst.status === 'Paid' ? 'text-green-600' : 'text-amber-500'}`}>{inst.status}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {mode === "create" && (
              <p className="mt-4 text-xs text-slate-400">
                Installment schedule will be generated automatically upon saving.
              </p>
            )}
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

function SummaryRow({
  label,
  value,
}: {
  label: string;
  value: number | string;
}) {
  return (
    <div className="flex justify-between gap-3">
      <span className="font-bold uppercase text-slate-500">
        {label}
      </span>
      <span className="font-mono text-slate-900">
        {typeof value === "number" ? value.toFixed(2) : value}
      </span>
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
