"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Banknote, ChevronDown, Plus, Save, Trash2, Undo2 } from "lucide-react";
import type { EmployeeLoanFormData, HrFormMode, LoanInstallmentFormData } from "@/types/hr/hr";
import {
  createLoanInstallmentRow,
  emptyEmployeeLoanFormData,
  findEmployeeLoanFormData,
  hrSelectOptions,
} from "@/services/hr/hr-service";

type EmployeeLoanFormProps = {
  mode?: HrFormMode;
  id?: string | null;
};

const inputClasses =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";

const labelClasses =
  "mb-1.5 ml-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500";

export default function EmployeeLoanForm({ mode = "create", id = null }: EmployeeLoanFormProps) {
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";

  const pageTitle = useMemo(() => {
    if (isViewMode) return "View Employee Loan";
    if (isEditMode) return "Edit Employee Loan";
    return "Create New Employee Loan";
  }, [isEditMode, isViewMode]);

  const initialFormData = useMemo(
    () => (mode === "create" ? { ...emptyEmployeeLoanFormData } : findEmployeeLoanFormData(id)),
    [id, mode],
  );

  return (
    <EmployeeLoanManageForm
      key={`${mode}:${id ?? "new"}`}
      id={id}
      pageTitle={pageTitle}
      isViewMode={isViewMode}
      isEditMode={isEditMode}
      initialFormData={initialFormData}
    />
  );
}

function EmployeeLoanManageForm({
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
  initialFormData: EmployeeLoanFormData;
}) {
  const router = useRouter();
  const [formData, setFormData] = useState<EmployeeLoanFormData>(initialFormData);

  const updateForm = <K extends keyof EmployeeLoanFormData>(key: K, value: EmployeeLoanFormData[K]) => {
    setFormData((previous) => ({ ...previous, [key]: value }));
  };

  const updateInstallment = <K extends keyof LoanInstallmentFormData>(
    index: number,
    key: K,
    value: LoanInstallmentFormData[K],
  ) => {
    setFormData((previous) => ({
      ...previous,
      installments: previous.installments.map((row, rowIndex) =>
        rowIndex === index ? { ...row, [key]: value } : row,
      ),
    }));
  };

  const addInstallmentRow = () => {
    setFormData((previous) => ({
      ...previous,
      installments: [...previous.installments, createLoanInstallmentRow(previous.installments.length + 1)],
    }));
  };

  const removeInstallmentRow = (index: number) => {
    setFormData((previous) => ({
      ...previous,
      installments: previous.installments.filter((_, rowIndex) => rowIndex !== index),
    }));
  };

  const totalScheduledAmount = formData.installments.reduce(
    (total, row) => total + (Number(row.amount) || 0),
    0,
  );

  const totalLoanAmount = Number(formData.amount) || 0;
  const paidAmount = (Number(formData.installment) || 0) * (Number(formData.paidMonths) || 0);
  const remainingAmount = Math.max(totalLoanAmount - paidAmount, 0);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    if (isViewMode) {
      router.back();
      return;
    }

    console.log(isEditMode ? "Updating employee loan:" : "Creating employee loan:", { id, ...formData });
    router.push("/hr/employeeloan");
  };

  return (
    <form onSubmit={handleSubmit} className="min-h-screen bg-white px-10 pb-36 font-sans">
      <div className="sticky left-0 right-0 top-0 z-10 mx-auto flex items-center justify-between bg-white py-10">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">{pageTitle}</h1>
          <p className="text-xs font-medium text-slate-500">HR Management · Employee Loan</p>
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
                <Banknote size={18} />
              </div>
              <div>
                <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Loan Information</h3>
                <p className="text-xs text-slate-500">Set employee loan amount, installment, months and paid months.</p>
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
                <label className={labelClasses}>Amount *</label>
                <input
                  type="number"
                  disabled={isViewMode}
                  required
                  className={inputClasses}
                  value={formData.amount}
                  onChange={(event) => updateForm("amount", event.target.value)}
                />
              </div>

              <div>
                <label className={labelClasses}>Installment *</label>
                <input
                  type="number"
                  disabled={isViewMode}
                  required
                  className={inputClasses}
                  value={formData.installment}
                  onChange={(event) => updateForm("installment", event.target.value)}
                />
              </div>

              <div>
                <label className={labelClasses}>Months *</label>
                <input
                  type="number"
                  disabled={isViewMode}
                  required
                  className={inputClasses}
                  value={formData.months}
                  onChange={(event) => updateForm("months", event.target.value)}
                />
              </div>

              <div>
                <label className={labelClasses}>Paid Months</label>
                <input
                  type="number"
                  disabled={isViewMode}
                  className={inputClasses}
                  value={formData.paidMonths}
                  onChange={(event) => updateForm("paidMonths", event.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
            <div className="mb-8 flex items-center justify-between gap-4 border-b border-slate-50 pb-4">
              <div className="flex items-center gap-2">
                <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
                  <Banknote size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Loan Installments</h3>
                  <p className="text-xs text-slate-500">Set due date and amount for installment rows.</p>
                </div>
              </div>
              {!isViewMode && (
                <button
                  type="button"
                  onClick={addInstallmentRow}
                  className="flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-xs font-bold uppercase text-slate-600 transition-all hover:bg-slate-50"
                >
                  <Plus size={15} />
                  Add Installment
                </button>
              )}
            </div>

            <div className="space-y-3">
              {formData.installments.map((row, index) => (
                <div key={row.id} className="grid grid-cols-1 gap-3 rounded-xl border border-slate-100 bg-slate-50/40 p-4 md:grid-cols-12">
                  <div className="md:col-span-5">
                    <label className={labelClasses}>Due Date</label>
                    <input
                      type="date"
                      disabled={isViewMode}
                      className={inputClasses}
                      value={row.dueDate}
                      onChange={(event) => updateInstallment(index, "dueDate", event.target.value)}
                    />
                  </div>
                  <div className="md:col-span-5">
                    <label className={labelClasses}>Amount</label>
                    <input
                      type="number"
                      disabled={isViewMode}
                      className={inputClasses}
                      value={row.amount}
                      onChange={(event) => updateInstallment(index, "amount", event.target.value)}
                    />
                  </div>
                  <div className="flex items-end md:col-span-1">
                    {!isViewMode && (
                      <button
                        type="button"
                        onClick={() => removeInstallmentRow(index)}
                        className="rounded-lg p-2 text-slate-400 transition-all hover:bg-red-50 hover:text-red-500"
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
              <Banknote size={18} className="text-accent-blue" />
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Loan Summary</h3>
            </div>
            <p className="text-xs leading-relaxed text-slate-500">
              Loan records are used to manage employee advance or loan recovery schedule.
            </p>
            <div className="mt-6 space-y-3 rounded-xl border border-slate-100 bg-slate-50/50 p-4 text-xs text-slate-600">
              <div className="flex justify-between gap-3">
                <span className="font-bold uppercase text-slate-500">Total Amount</span>
                <span className="font-mono text-slate-900">{totalLoanAmount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="font-bold uppercase text-slate-500">Scheduled</span>
                <span className="font-mono text-slate-900">{totalScheduledAmount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="font-bold uppercase text-slate-500">Remaining</span>
                <span className="font-mono text-slate-900">{remainingAmount.toFixed(2)}</span>
              </div>
            </div>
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
