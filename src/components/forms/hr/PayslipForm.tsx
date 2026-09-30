"use client";
import SearchableSelect from "@/components/ui/SearchableSelect";

import React, { useEffect, useMemo, useState } from "react"; import { useRouter } from "next/navigation";
import { ChevronDown, ReceiptText, Save, Undo2 } from "lucide-react";
import type { PayslipFormData } from "@/types/hr/payslip";
import type { HrFormMode, HrSelectOption } from "@/types/hr/hr";
import { fetchEmployeeOptions } from "@/services/hr/employee-service";
import { fetchPayrollProcessOptions } from "@/services/hr/payroll-process-service";
import { hrSelectOptions } from "@/services/hr/hr-service";
import { buildPayslipPayload, createPayslip, emptyPayslipFormData, getPayslipById, updatePayslip } from "@/services/hr/payslip-service";

type Props = { mode?: HrFormMode; id?: string | null; };
const inputClasses = "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";
const labelClasses = "mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500";

export default function PayslipForm({ mode = "create", id = null }: Props) {
  const router = useRouter();
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";
  const [formData, setFormData] = useState<PayslipFormData>({ ...emptyPayslipFormData });
  const [employeeOptions, setEmployeeOptions] = useState<HrSelectOption[]>([]);
  const [payrollOptions, setPayrollOptions] = useState<HrSelectOption[]>([]);
  const [loading, setLoading] = useState(isEditMode || isViewMode);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [lookupError, setLookupError] = useState("");

  const pageTitle = useMemo(() => isViewMode ? "View Payslip" : isEditMode ? "Edit Payslip" : "Create New Payslip", [isEditMode, isViewMode]);

  useEffect(() => {
    let cancelled = false;
    async function loadRecord() {
      if (!isEditMode && !isViewMode) { setLoading(false); return; }
      if (!id) { setErrorMessage("Payslip ID is required."); setLoading(false); return; }
      try { setLoading(true); const data = await getPayslipById(id); if (!cancelled) setFormData(data); }
      catch (error) { if (!cancelled) setErrorMessage(error instanceof Error ? error.message : "Failed to load payslip."); }
      finally { if (!cancelled) setLoading(false); }
    }
    void loadRecord();
    return () => { cancelled = true; };
  }, [id, isEditMode, isViewMode]);

  useEffect(() => {
    let cancelled = false;
    async function loadLookups() {
      const [employees, payrolls] = await Promise.allSettled([fetchEmployeeOptions(), fetchPayrollProcessOptions()]);
      if (cancelled) return;
      if (employees.status === "fulfilled") setEmployeeOptions(employees.value);
      if (payrolls.status === "fulfilled") setPayrollOptions(payrolls.value);
      const errors = [employees, payrolls].filter((result) => result.status === "rejected") as PromiseRejectedResult[];
      if (errors.length) setLookupError(errors.map((result) => result.reason instanceof Error ? result.reason.message : "Lookup failed.").join(" "));
    }
    void loadLookups();
    return () => { cancelled = true; };
  }, []);

  const resolvedEmployeeOptions = useMemo(() => withSavedOption(employeeOptions, formData.employeeId, "Employee"), [employeeOptions, formData.employeeId]);
  const resolvedPayrollOptions = useMemo(() => withSavedOption(payrollOptions, formData.payrollProcessId, "Payroll Process"), [payrollOptions, formData.payrollProcessId]);
  const updateForm = <K extends keyof PayslipFormData>(key: K, value: PayslipFormData[K]) => setFormData((previous) => ({ ...previous, [key]: value }));

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (isViewMode) { router.back(); return; }
    try {
      setSaving(true); setErrorMessage("");
      const payload = buildPayslipPayload(formData);
      if (isEditMode) { if (!id) throw new Error("Payslip ID is required."); await updatePayslip(id, payload); }
      else await createPayslip(payload);
      router.push("/hr/payslip"); router.refresh();
    } catch (error) { setErrorMessage(error instanceof Error ? error.message : "Failed to save payslip."); }
    finally { setSaving(false); }
  }

  if (loading) return <div className="min-h-screen bg-white p-10 text-sm text-slate-400">Synchronizing with server...</div>;

  return <form onSubmit={handleSubmit} className="min-h-screen bg-white px-10 pb-36 font-sans">
    <div className="sticky left-0 right-0 top-0 z-10 mx-auto flex items-center justify-between bg-white py-10"><div><h1 className="text-xl font-semibold tracking-tight text-slate-900">{pageTitle}</h1><p className="text-xs font-medium text-slate-500">HR Management · Payslip</p></div><div className="flex items-center gap-3"><button type="button" onClick={() => router.back()} className="flex items-center gap-2 rounded-lg px-5 py-2 text-xs font-bold uppercase text-slate-500 hover:bg-slate-50 hover:cursor-pointer"><Undo2 size={16} />{isViewMode ? "Back" : "Discard"}</button>{!isViewMode && <button type="submit" disabled={saving} className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white disabled:opacity-60 hover:cursor-pointer"><Save size={16} />{saving ? "Saving..." : isEditMode ? "Update now" : "Save now"}</button>}</div></div>
    {(errorMessage || lookupError) && <div className="mx-auto mb-6 space-y-3">{errorMessage && <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">{errorMessage}</div>}{lookupError && <div className="rounded-xl border border-amber-100 bg-amber-50 px-4 py-3 text-sm text-amber-700">Lookup: {lookupError}</div>}</div>}
    <div className="mx-auto grid grid-cols-1 gap-8 lg:grid-cols-12"><div className="lg:col-span-8"><div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm"><div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4"><div className="rounded-lg bg-blue-50 p-2 text-accent-blue"><ReceiptText size={18} /></div><div><h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Payslip Information</h3><p className="text-xs text-slate-500">Set employee, payroll process, totals and status from the backend contract.</p></div></div><div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      <Field label="Employee *"><SelectField disabled={isViewMode || saving} required value={formData.employeeId} onChange={(value) => updateForm("employeeId", value)} searchable options={resolvedEmployeeOptions} placeholder="Select Employee" /></Field>
      <Field label="Payroll Process *"><SelectField disabled={isViewMode || saving} required value={formData.payrollProcessId} onChange={(value) => updateForm("payrollProcessId", value)} searchable options={resolvedPayrollOptions} placeholder="Select Payroll Process" /></Field>
      <Field label="Process Month *"><SelectField disabled={isViewMode || saving} required value={formData.processMonth} onChange={(value) => updateForm("processMonth", value)} options={hrSelectOptions.months} placeholder="Select Month" /></Field>
      <Field label="Process Year *"><input type="number" min="1900" disabled={isViewMode || saving} required className={inputClasses} value={formData.processYear} onChange={(event) => updateForm("processYear", event.target.value)} /></Field>
      <NumberField label="Gross Salary *" value={formData.grossSalary} disabled={isViewMode || saving} onChange={(value) => updateForm("grossSalary", value)} />
      <Field label="Status *"><SelectField disabled={isViewMode || saving} required value={formData.status} onChange={(value) => updateForm("status", value)} options={hrSelectOptions.payslipStatuses} placeholder="Select Status" /></Field>
      <NumberField label="Total Earning *" value={formData.totalEarning} disabled={isViewMode || saving} onChange={(value) => updateForm("totalEarning", value)} />
      <NumberField label="Total Deduction *" value={formData.totalDeduction} disabled={isViewMode || saving} onChange={(value) => updateForm("totalDeduction", value)} />
      <NumberField label="Net Payable *" value={formData.netPayable} disabled={isViewMode || saving} onChange={(value) => updateForm("netPayable", value)} />
    </div></div></div><div className="lg:col-span-4"><div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm"><div className="mb-3 flex items-center gap-2"><ReceiptText size={18} className="text-accent-blue" /><h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Payslip Components</h3></div><p className="text-xs leading-relaxed text-slate-500">Calculated earnings and deductions for this payslip.</p>
      {formData.components && formData.components.length > 0 ? (
        <div className="mt-4 flex flex-col gap-2">
          {formData.components.map((c) => (
            <div key={c.id} className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 p-3 text-sm">
              <div>
                <p className="font-medium text-slate-900">{c.salaryComponentName || `Component #${c.salaryComponentId}`}</p>
                <p className="text-xs text-slate-500">{c.type}</p>
              </div>
              <div className={`font-semibold ${c.type === 'Earning' ? 'text-green-600' : 'text-red-600'}`}>
                {c.type === 'Earning' ? '+' : '-'}{c.amount}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-4 rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500">No components generated yet.</div>
      )}
    </div></div></div>
  </form>;
}

function withSavedOption(options: HrSelectOption[], value: string, label: string): HrSelectOption[] { if (!value || options.some((option) => option.value === value)) return options; return [{ value, label: `${label} #${value}`, meta: "Saved backend relation" }, ...options]; }
function Field({ label, children }: { label: string; children: React.ReactNode; }) { return <div><label className={labelClasses}>{label}</label>{children}</div>; }
function NumberField({ label, value, disabled, onChange }: { label: string; value: string; disabled: boolean; onChange: (value: string) => void; }) { return <Field label={label}><input type="number" min="0" step="0.01" disabled={disabled} required className={inputClasses} value={value} onChange={(event) => onChange(event.target.value)} /></Field>; }
function SelectField({ disabled, required, value, onChange, options, placeholder, searchable,
}: {
  disabled?: boolean; required?: boolean; value: string; onChange: (value: string) => void; options: HrSelectOption[]; placeholder: string; searchable?: boolean;
}) {
  return <div className="relative">{searchable ? (
    <SearchableSelect disabled={disabled} required={required} value={value} onChange={(event) => onChange(event.target.value)} className={`${inputClasses} appearance-none pr-10`}><option value="">{placeholder}</option>{options.map((option) => <option key={option.value} value={option.value}>{option.label}{option.meta ? ` — ${option.meta}` : ""}</option>)}</SearchableSelect>
  ) : (
    <select disabled={disabled} required={required} value={value} onChange={(event) => onChange(event.target.value)} className={`${inputClasses} appearance-none pr-10`}><option value="">{placeholder}</option>{options.map((option) => <option key={option.value} value={option.value}>{option.label}{option.meta ? ` — ${option.meta}` : ""}</option>)}</select>
  )}<ChevronDown size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" /></div>;
}
