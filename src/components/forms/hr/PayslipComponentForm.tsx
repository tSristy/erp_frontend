"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, ReceiptText, Save, Undo2 } from "lucide-react";
import type { PayslipComponentFormData } from "@/types/hr/payslip-component";
import type { HrFormMode, HrSelectOption } from "@/types/hr/hr";
import { fetchPayslipOptions } from "@/services/hr/payslip-service";
import { fetchSalaryComponentOptions } from "@/services/hr/salary-component-service";
import { hrSelectOptions } from "@/services/hr/hr-service";
import {
  buildPayslipComponentPayload,
  createPayslipComponent,
  emptyPayslipComponentFormData,
  getPayslipComponentById,
  updatePayslipComponent,
} from "@/services/hr/payslip-component-service";

type Props = { mode?: HrFormMode; id?: string | null };
const inputClasses = "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";
const labelClasses = "mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500";

export default function PayslipComponentForm({ mode = "create", id = null }: Props) {
  const router = useRouter();
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";
  const [formData, setFormData] = useState<PayslipComponentFormData>({ ...emptyPayslipComponentFormData });
  const [payslipOptions, setPayslipOptions] = useState<HrSelectOption[]>([]);
  const [salaryComponentOptions, setSalaryComponentOptions] = useState<HrSelectOption[]>([]);
  const [loading, setLoading] = useState(isEditMode || isViewMode);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [lookupError, setLookupError] = useState("");

  const pageTitle = useMemo(() => isViewMode ? "View Payslip Component" : isEditMode ? "Edit Payslip Component" : "Create New Payslip Component", [isEditMode, isViewMode]);

  useEffect(() => {
    let cancelled = false;
    async function loadRecord() {
      if (!isEditMode && !isViewMode) { setLoading(false); return; }
      if (!id) { setErrorMessage("Payslip component ID is required."); setLoading(false); return; }
      try { setLoading(true); const data = await getPayslipComponentById(id); if (!cancelled) setFormData(data); }
      catch (error) { if (!cancelled) setErrorMessage(error instanceof Error ? error.message : "Failed to load payslip component."); }
      finally { if (!cancelled) setLoading(false); }
    }
    void loadRecord();
    return () => { cancelled = true; };
  }, [id, isEditMode, isViewMode]);

  useEffect(() => {
    let cancelled = false;
    async function loadLookups() {
      const [payslips, components] = await Promise.allSettled([fetchPayslipOptions(), fetchSalaryComponentOptions()]);
      if (cancelled) return;
      if (payslips.status === "fulfilled") setPayslipOptions(payslips.value);
      if (components.status === "fulfilled") setSalaryComponentOptions(components.value);
      const errors = [payslips, components].filter((result) => result.status === "rejected") as PromiseRejectedResult[];
      if (errors.length) setLookupError(errors.map((result) => result.reason instanceof Error ? result.reason.message : "Lookup failed.").join(" "));
    }
    void loadLookups();
    return () => { cancelled = true; };
  }, []);

  const resolvedPayslipOptions = useMemo(() => withSavedOption(payslipOptions, formData.payslipId, "Payslip"), [payslipOptions, formData.payslipId]);
  const resolvedSalaryOptions = useMemo(() => withSavedOption(salaryComponentOptions, formData.salaryComponentId, "Salary Component"), [salaryComponentOptions, formData.salaryComponentId]);
  const updateForm = <K extends keyof PayslipComponentFormData>(key: K, value: PayslipComponentFormData[K]) => setFormData((previous) => ({ ...previous, [key]: value }));

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (isViewMode) { router.back(); return; }
    try {
      setSaving(true); setErrorMessage("");
      const payload = buildPayslipComponentPayload(formData);
      if (isEditMode) { if (!id) throw new Error("Payslip component ID is required."); await updatePayslipComponent(id, payload); }
      else await createPayslipComponent(payload);
      router.push("/hr/payslipcomponent"); router.refresh();
    } catch (error) { setErrorMessage(error instanceof Error ? error.message : "Failed to save payslip component."); }
    finally { setSaving(false); }
  }

  if (loading) return <div className="min-h-screen bg-white p-10 text-sm text-slate-400">Synchronizing with server...</div>;

  return <form onSubmit={handleSubmit} className="min-h-screen bg-white px-10 pb-36 font-sans">
    <div className="sticky left-0 right-0 top-0 z-10 mx-auto flex items-center justify-between bg-white py-10"><div><h1 className="text-xl font-semibold tracking-tight text-slate-900">{pageTitle}</h1><p className="text-xs font-medium text-slate-500">HR Management · Payslip Component</p></div><div className="flex items-center gap-3"><button type="button" onClick={() => router.back()} className="flex items-center gap-2 rounded-lg px-5 py-2 text-xs font-bold uppercase text-slate-500 hover:bg-slate-50 hover:cursor-pointer"><Undo2 size={16}/>{isViewMode ? "Back" : "Discard"}</button>{!isViewMode && <button type="submit" disabled={saving} className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white disabled:opacity-60 hover:cursor-pointer"><Save size={16}/>{saving ? "Saving..." : isEditMode ? "Update now" : "Save now"}</button>}</div></div>
    {(errorMessage || lookupError) && <div className="mx-auto mb-6 space-y-3">{errorMessage && <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">{errorMessage}</div>}{lookupError && <div className="rounded-xl border border-amber-100 bg-amber-50 px-4 py-3 text-sm text-amber-700">Lookup: {lookupError}</div>}</div>}
    <div className="mx-auto grid grid-cols-1 gap-8 lg:grid-cols-12"><div className="lg:col-span-8"><div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm"><div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4"><div className="rounded-lg bg-blue-50 p-2 text-accent-blue"><ReceiptText size={18}/></div><div><h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Payslip Component Information</h3><p className="text-xs text-slate-500">Connect persisted payslip and salary component records.</p></div></div><div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      <Field label="Payslip *"><SelectField disabled={isViewMode || saving} required value={formData.payslipId} onChange={(value) => updateForm("payslipId", value)} options={resolvedPayslipOptions} placeholder="Select Payslip"/></Field>
      <Field label="Salary Component *"><SelectField disabled={isViewMode || saving} required value={formData.salaryComponentId} onChange={(value) => updateForm("salaryComponentId", value)} options={resolvedSalaryOptions} placeholder="Select Salary Component"/></Field>
      <Field label="Type *"><SelectField disabled={isViewMode || saving} required value={formData.type} onChange={(value) => updateForm("type", value)} options={hrSelectOptions.salaryComponentTypes} placeholder="Select Type"/></Field>
      <Field label="Amount *"><input type="number" min="0" step="0.01" disabled={isViewMode || saving} required className={inputClasses} value={formData.amount} onChange={(event) => updateForm("amount", event.target.value)}/></Field>
    </div></div></div><div className="lg:col-span-4"><div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm"><div className="mb-3 flex items-center gap-2"><ReceiptText size={18} className="text-accent-blue"/><h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Component Relation</h3></div><p className="text-xs leading-relaxed text-slate-500">Payslip and Salary Component dropdowns use real API IDs; no browser-only nested row persistence is used.</p></div></div></div>
  </form>;
}

function withSavedOption(options: HrSelectOption[], value: string, label: string): HrSelectOption[] { if (!value || options.some((option) => option.value === value)) return options; return [{ value, label: `${label} #${value}`, meta: "Saved backend relation" }, ...options]; }
function Field({ label, children }: { label: string; children: React.ReactNode }) { return <div><label className={labelClasses}>{label}</label>{children}</div>; }
function SelectField({ disabled, required, value, onChange, options, placeholder }: { disabled?: boolean; required?: boolean; value: string; onChange: (value: string) => void; options: HrSelectOption[]; placeholder: string }) { return <div className="relative"><select disabled={disabled} required={required} value={value} onChange={(event) => onChange(event.target.value)} className={`${inputClasses} appearance-none pr-10`}><option value="">{placeholder}</option>{options.map((option) => <option key={option.value} value={option.value}>{option.label}{option.meta ? ` — ${option.meta}` : ""}</option>)}</select><ChevronDown size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400"/></div>; }
