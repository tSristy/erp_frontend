"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, ReceiptText, Save, Undo2 } from "lucide-react";
import type { PayrollProcessFormData } from "@/types/hr/payroll-process";
import type { HrFormMode, HrSelectOption } from "@/types/hr/hr";
import { hrSelectOptions } from "@/services/hr/hr-service";
import {
  buildPayrollProcessPayload,
  createPayrollProcess,
  emptyPayrollProcessFormData,
  getPayrollProcessById,
  updatePayrollProcess,
} from "@/services/hr/payroll-process-service";

type Props = { mode?: HrFormMode; id?: string | null };
const inputClasses = "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";
const labelClasses = "mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500";

export default function PayrollProcessForm({ mode = "create", id = null }: Props) {
  const router = useRouter();
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";
  const [formData, setFormData] = useState<PayrollProcessFormData>({ ...emptyPayrollProcessFormData });
  const [loading, setLoading] = useState(isEditMode || isViewMode);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const pageTitle = useMemo(() => isViewMode ? "View Payroll Process" : isEditMode ? "Edit Payroll Process" : "Create New Payroll Process", [isEditMode, isViewMode]);
  const calculatedNetPayment = (Number(formData.totalEarning) || 0) - (Number(formData.totalDeduction) || 0);

  useEffect(() => {
    let cancelled = false;
    async function loadRecord() {
      if (!isEditMode && !isViewMode) { setLoading(false); return; }
      if (!id) { setErrorMessage("Payroll process ID is required."); setLoading(false); return; }
      try { setLoading(true); const data = await getPayrollProcessById(id); if (!cancelled) setFormData(data); }
      catch (error) { if (!cancelled) setErrorMessage(error instanceof Error ? error.message : "Failed to load payroll process."); }
      finally { if (!cancelled) setLoading(false); }
    }
    void loadRecord();
    return () => { cancelled = true; };
  }, [id, isEditMode, isViewMode]);

  const updateForm = <K extends keyof PayrollProcessFormData>(key: K, value: PayrollProcessFormData[K]) => setFormData((previous) => ({ ...previous, [key]: value }));

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (isViewMode) { router.back(); return; }
    try {
      setSaving(true); setErrorMessage("");
      const payload = buildPayrollProcessPayload(formData);
      if (isEditMode) { if (!id) throw new Error("Payroll process ID is required."); await updatePayrollProcess(id, payload); }
      else await createPayrollProcess(payload);
      router.push("/hr/payrollprocess"); router.refresh();
    } catch (error) { setErrorMessage(error instanceof Error ? error.message : "Failed to save payroll process."); }
    finally { setSaving(false); }
  }

  if (loading) return <div className="min-h-screen bg-white p-10 text-sm text-slate-400">Synchronizing with server...</div>;

  return <form onSubmit={handleSubmit} className="min-h-screen bg-white px-10 pb-36 font-sans">
    <div className="sticky left-0 right-0 top-0 z-10 mx-auto flex items-center justify-between bg-white py-10"><div><h1 className="text-xl font-semibold tracking-tight text-slate-900">{pageTitle}</h1><p className="text-xs font-medium text-slate-500">HR Management · Payroll Process</p></div><div className="flex items-center gap-3"><button type="button" onClick={() => router.back()} className="flex items-center gap-2 rounded-lg px-5 py-2 text-xs font-bold uppercase text-slate-500 hover:bg-slate-50 hover:cursor-pointer"><Undo2 size={16}/>{isViewMode ? "Back" : "Discard"}</button>{!isViewMode && <button type="submit" disabled={saving} className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white disabled:opacity-60 hover:cursor-pointer"><Save size={16}/>{saving ? "Saving..." : isEditMode ? "Update now" : "Save now"}</button>}</div></div>
    {errorMessage && <div className="mx-auto mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">{errorMessage}</div>}
    <div className="mx-auto grid grid-cols-1 gap-8 lg:grid-cols-12"><div className="lg:col-span-8"><div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm"><div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4"><div className="rounded-lg bg-blue-50 p-2 text-accent-blue"><ReceiptText size={18}/></div><div><h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Payroll Process Information</h3><p className="text-xs text-slate-500">Persist monthly payroll process values from the backend contract.</p></div></div><div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      <Field label="Process Date *"><input type="date" disabled={isViewMode || saving} required className={inputClasses} value={formData.processDate} onChange={(event) => updateForm("processDate", event.target.value)}/></Field>
      <Field label="Process Month *"><SelectField disabled={isViewMode || saving} required value={formData.processMonth} onChange={(value) => updateForm("processMonth", value)} options={hrSelectOptions.months} placeholder="Select Month"/></Field>
      <Field label="Process Year *"><input type="number" min="1900" disabled={isViewMode || saving} required className={inputClasses} value={formData.processYear} onChange={(event) => updateForm("processYear", event.target.value)}/></Field>
      <Field label="Status *"><SelectField disabled={isViewMode || saving} required value={formData.status} onChange={(value) => updateForm("status", value)} options={hrSelectOptions.payrollStatuses} placeholder="Select Status"/></Field>
      <NumberField label="Total Earning *" value={formData.totalEarning} disabled={isViewMode || saving} onChange={(value) => updateForm("totalEarning", value)}/>
      <NumberField label="Total Deduction *" value={formData.totalDeduction} disabled={isViewMode || saving} onChange={(value) => updateForm("totalDeduction", value)}/>
      <NumberField label="Net Payment *" value={formData.netPayment} disabled={isViewMode || saving} onChange={(value) => updateForm("netPayment", value)}/>
    </div></div></div><div className="lg:col-span-4"><div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm"><div className="mb-3 flex items-center gap-2"><ReceiptText size={18} className="text-accent-blue"/><h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Payroll Summary</h3></div><p className="text-xs leading-relaxed text-slate-500">The preview below is client-side only; persisted values come from the backend.</p><div className="mt-5 rounded-xl bg-slate-50 p-4"><p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Earning − Deduction Preview</p><p className="mt-1 text-lg font-semibold text-slate-900">{calculatedNetPayment}</p></div></div></div></div>
  </form>;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) { return <div><label className={labelClasses}>{label}</label>{children}</div>; }
function NumberField({ label, value, disabled, onChange }: { label: string; value: string; disabled: boolean; onChange: (value: string) => void }) { return <Field label={label}><input type="number" min="0" step="0.01" disabled={disabled} required className={inputClasses} value={value} onChange={(event) => onChange(event.target.value)}/></Field>; }
function SelectField({ disabled, required, value, onChange, options, placeholder }: { disabled?: boolean; required?: boolean; value: string; onChange: (value: string) => void; options: HrSelectOption[]; placeholder: string }) { return <div className="relative"><select disabled={disabled} required={required} value={value} onChange={(event) => onChange(event.target.value)} className={`${inputClasses} appearance-none pr-10`}><option value="">{placeholder}</option>{options.map((option) => <option key={option.value} value={option.value}>{option.label}{option.meta ? ` — ${option.meta}` : ""}</option>)}</select><ChevronDown size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400"/></div>; }
