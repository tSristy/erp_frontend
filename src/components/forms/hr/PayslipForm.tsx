"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Plus, ReceiptText, Save, Trash2, Undo2 } from "lucide-react";
import type { HrFormMode, PayslipComponentFormData, PayslipFormData } from "@/types/hr/hr";
import {
  createPayslipComponentRow,
  emptyPayslipFormData,
  findPayslipFormData,
  hrSelectOptions,
} from "@/services/hr/hr-service";

type PayslipFormProps = {
  mode?: HrFormMode;
  id?: string | null;
};

const inputClasses =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";

const labelClasses =
  "mb-1.5 ml-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500";

export default function PayslipForm({ mode = "create", id = null }: PayslipFormProps) {
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";

  const pageTitle = useMemo(() => {
    if (isViewMode) return "View Payslip";
    if (isEditMode) return "Edit Payslip";
    return "Create New Payslip";
  }, [isEditMode, isViewMode]);

  const initialFormData = useMemo(
    () => (mode === "create" ? { ...emptyPayslipFormData } : findPayslipFormData(id)),
    [id, mode],
  );

  return (
    <PayslipManageForm
      key={`${mode}:${id ?? "new"}`}
      id={id}
      pageTitle={pageTitle}
      isViewMode={isViewMode}
      isEditMode={isEditMode}
      initialFormData={initialFormData}
    />
  );
}

function PayslipManageForm({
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
  initialFormData: PayslipFormData;
}) {
  const router = useRouter();
  const [formData, setFormData] = useState<PayslipFormData>(initialFormData);

  const calculatedTotalEarning = formData.components
    .filter((row) => row.type === "Earning")
    .reduce((total, row) => total + (Number(row.amount) || 0), 0);

  const calculatedTotalDeduction = formData.components
    .filter((row) => row.type === "Deduction")
    .reduce((total, row) => total + (Number(row.amount) || 0), 0);

  const calculatedNetPayable = calculatedTotalEarning - calculatedTotalDeduction;

  const updateForm = <K extends keyof PayslipFormData>(key: K, value: PayslipFormData[K]) => {
    setFormData((previous) => ({ ...previous, [key]: value }));
  };

  const updateComponent = <K extends keyof PayslipComponentFormData>(
    index: number,
    key: K,
    value: PayslipComponentFormData[K],
  ) => {
    setFormData((previous) => ({
      ...previous,
      components: previous.components.map((row, rowIndex) =>
        rowIndex === index ? { ...row, [key]: value } : row,
      ),
    }));
  };

  const addComponentRow = () => {
    setFormData((previous) => ({
      ...previous,
      components: [...previous.components, createPayslipComponentRow(previous.components.length + 1)],
    }));
  };

  const removeComponentRow = (index: number) => {
    setFormData((previous) => ({
      ...previous,
      components: previous.components.filter((_, rowIndex) => rowIndex !== index),
    }));
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    if (isViewMode) {
      router.back();
      return;
    }

    const payload: PayslipFormData = {
      ...formData,
      totalEarning: String(calculatedTotalEarning),
      totalDeduction: String(calculatedTotalDeduction),
      netPayable: String(calculatedNetPayable),
    };

    console.log(isEditMode ? "Updating Payslip:" : "Creating Payslip:", { id, ...payload });
    router.push("/hr/payslip");
  };

  return (
    <form onSubmit={handleSubmit} className="min-h-screen bg-white px-10 pb-36 font-sans">
      <div className="sticky left-0 right-0 top-0 z-10 mx-auto flex items-center justify-between bg-white py-10">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">{pageTitle}</h1>
          <p className="text-xs font-medium text-slate-500">HR Management · Payslip</p>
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
                <ReceiptText size={18} />
              </div>
              <div>
                <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Payslip Information</h3>
                <p className="text-xs text-slate-500">Set employee, payroll process, month, year and status.</p>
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
                <label className={labelClasses}>Payroll Process *</label>
                <SelectField
                  disabled={isViewMode}
                  required
                  value={formData.payrollProcess}
                  onChange={(value) => updateForm("payrollProcess", value)}
                  options={hrSelectOptions.payrollProcesses}
                  placeholder="Select Payroll Process"
                />
              </div>
              <div>
                <label className={labelClasses}>Process Month *</label>
                <SelectField
                  disabled={isViewMode}
                  required
                  value={formData.processMonth}
                  onChange={(value) => updateForm("processMonth", value)}
                  options={hrSelectOptions.months}
                  placeholder="Select Month"
                />
              </div>
              <div>
                <label className={labelClasses}>Process Year *</label>
                <input
                  type="number"
                  disabled={isViewMode}
                  required
                  className={inputClasses}
                  placeholder="2026"
                  value={formData.processYear}
                  onChange={(event) => updateForm("processYear", event.target.value)}
                />
              </div>
              <div>
                <label className={labelClasses}>Gross Salary *</label>
                <input
                  type="number"
                  disabled={isViewMode}
                  required
                  className={inputClasses}
                  placeholder="0"
                  value={formData.grossSalary}
                  onChange={(event) => updateForm("grossSalary", event.target.value)}
                />
              </div>
              <div>
                <label className={labelClasses}>Status *</label>
                <SelectField
                  disabled={isViewMode}
                  required
                  value={formData.status}
                  onChange={(value) => updateForm("status", value)}
                  options={hrSelectOptions.payslipStatuses}
                  placeholder="Select Status"
                />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
            <div className="mb-6 flex items-center justify-between border-b border-slate-50 pb-4">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Payslip Components</h3>
                <p className="text-xs text-slate-500">Add earning and deduction component rows.</p>
              </div>
              {!isViewMode && (
                <button
                  type="button"
                  onClick={addComponentRow}
                  className="flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-xs font-bold uppercase text-slate-600 transition-all hover:bg-slate-50"
                >
                  <Plus size={15} />
                  Add Row
                </button>
              )}
            </div>

            <div className="overflow-hidden rounded-xl border border-slate-100">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Salary Component</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Amount</th>
                    {!isViewMode && <th className="w-16 px-4 py-3 text-right">Action</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {formData.components.length === 0 ? (
                    <tr>
                      <td colSpan={isViewMode ? 3 : 4} className="px-4 py-8 text-center text-xs text-slate-400">
                        No payslip component rows added.
                      </td>
                    </tr>
                  ) : (
                    formData.components.map((row, index) => (
                      <tr key={row.id}>
                        <td className="px-4 py-3">
                          <SelectField
                            disabled={isViewMode}
                            value={row.salaryComponent}
                            onChange={(value) => updateComponent(index, "salaryComponent", value)}
                            options={hrSelectOptions.salaryComponents}
                            placeholder="Select Component"
                          />
                        </td>
                        <td className="px-4 py-3">
                          <SelectField
                            disabled={isViewMode}
                            value={row.type}
                            onChange={(value) => updateComponent(index, "type", value)}
                            options={hrSelectOptions.salaryComponentTypes}
                            placeholder="Select Type"
                          />
                        </td>
                        <td className="px-4 py-3">
                          <input
                            type="number"
                            disabled={isViewMode}
                            className={inputClasses}
                            value={row.amount}
                            onChange={(event) => updateComponent(index, "amount", event.target.value)}
                          />
                        </td>
                        {!isViewMode && (
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => removeComponentRow(index)}
                              className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-500"
                            >
                              <Trash2 size={16} />
                            </button>
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
            <div className="mb-3 flex items-center gap-2">
              <ReceiptText size={18} className="text-accent-blue" />
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Payslip Summary</h3>
            </div>
            <p className="text-xs leading-relaxed text-slate-500">Summary values are calculated from earning and deduction rows.</p>

            <div className="mt-5 space-y-3">
              <SummaryRow label="Total Earning" value={calculatedTotalEarning} />
              <SummaryRow label="Total Deduction" value={calculatedTotalDeduction} />
              <SummaryRow label="Net Payable" value={calculatedNetPayable} strong />
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}

function SummaryRow({ label, value, strong }: { label: string; value: number; strong?: boolean }) {
  return (
    <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{label}</span>
      <span className={strong ? "text-base font-semibold text-slate-900" : "font-mono text-sm text-slate-600"}>{value}</span>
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
