"use client";
import SearchableSelect from "@/components/ui/SearchableSelect";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Printer, Save, Undo2, UserCheck } from "lucide-react";
import type { EmployeeConfirmationFormData } from "@/types/hr/employee-confirmation";
import type { HrFormMode, HrSelectOption } from "@/types/hr/hr";
import { hrSelectOptions } from "@/services/hr/hr-service";
import { fetchEmployeeOptions } from "@/services/hr/employee-service";
import { buildEmployeeConfirmationPayload, createEmployeeConfirmation, emptyEmployeeConfirmationFormData, getEmployeeConfirmationById, updateEmployeeConfirmation } from "@/services/hr/employee-confirmation-service";

type Props = { mode?: HrFormMode; id?: string | null; };
const inputClasses = "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";
const labelClasses = "mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500";

export default function EmployeeConfirmationForm({ mode = "create", id = null }: Props) {
  const router = useRouter();
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";
  const [formData, setFormData] = useState<EmployeeConfirmationFormData>({ ...emptyEmployeeConfirmationFormData });
  const [employeeOptions, setEmployeeOptions] = useState<HrSelectOption[]>([]);
  const [loading, setLoading] = useState(isEditMode || isViewMode);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [lookupError, setLookupError] = useState("");
  const pageTitle = useMemo(() => isViewMode ? "View Employee Confirmation" : isEditMode ? "Edit Employee Confirmation" : "Create New Employee Confirmation", [isEditMode, isViewMode]);

  useEffect(() => { let cancelled = false; (async () => { if (!isEditMode && !isViewMode) { setLoading(false); return; } if (!id) { setErrorMessage("Employee confirmation ID is required to load this record."); setLoading(false); return; } try { setLoading(true); setErrorMessage(""); const record = await getEmployeeConfirmationById(id); if (!cancelled) setFormData(record); } catch (error) { if (!cancelled) setErrorMessage(error instanceof Error ? error.message : "Failed to load employee confirmation."); } finally { if (!cancelled) setLoading(false); } })(); return () => { cancelled = true; }; }, [id, isEditMode, isViewMode]);
  useEffect(() => { let cancelled = false; (async () => { try { setLookupError(""); const options = await fetchEmployeeOptions(); if (!cancelled) setEmployeeOptions(options); } catch (error) { if (!cancelled) { setEmployeeOptions([]); setLookupError(error instanceof Error ? error.message : "Failed to load employees."); } } })(); return () => { cancelled = true; }; }, []);
  const resolvedEmployees = useMemo(() => !formData.employeeId || employeeOptions.some(o => o.value === formData.employeeId) ? employeeOptions : [{ value: formData.employeeId, label: `Employee #${formData.employeeId}`, meta: "Saved backend relation" }, ...employeeOptions], [employeeOptions, formData.employeeId]);
  const updateForm = <K extends keyof EmployeeConfirmationFormData>(key: K, value: EmployeeConfirmationFormData[K]) => setFormData(p => ({ ...p, [key]: value }));
  const handleSubmit = async (event: React.FormEvent) => { event.preventDefault(); if (isViewMode) { router.back(); return; } try { setSaving(true); setErrorMessage(""); const payload = buildEmployeeConfirmationPayload(formData); if (isEditMode) { if (!id) throw new Error("Employee confirmation ID is required to update this record."); await updateEmployeeConfirmation(id, payload); } else { await createEmployeeConfirmation(payload); } router.push("/hr/employeeconfirmation"); router.refresh(); } catch (error) { setErrorMessage(error instanceof Error ? error.message : "Failed to save employee confirmation."); } finally { setSaving(false); } };

  if (loading) return <div className="min-h-screen bg-white p-10 font-sans"><div className="py-5"><div className="z-50 h-1 w-full overflow-hidden bg-gray-200"><div className="h-full animate-linear-loading bg-blue-100" /></div><div className="animate-pulse py-20 text-center text-sm text-slate-400">Loading employee confirmation...</div></div></div>;
  return <form onSubmit={handleSubmit} className="min-h-screen bg-white px-10 pb-36 font-sans">
    <div className="sticky left-0 right-0 top-0 z-10 mx-auto flex items-center justify-between bg-white py-10"><div><h1 className="text-xl font-semibold tracking-tight text-slate-900">{pageTitle}</h1><p className="text-xs font-medium text-slate-500">HR Management · Employee Confirmation</p></div><div className="flex items-center gap-3">{id && <button type="button" onClick={() => window.open(`/print/hr/employee-confirmation/${encodeURIComponent(String(id))}`, "_blank")} className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-5 py-2 text-xs font-bold uppercase text-slate-700 transition-all hover:bg-slate-50 hover:cursor-pointer"><Printer size={16} />Print</button>}<button type="button" onClick={() => router.back()} className="flex items-center gap-2 rounded-lg px-5 py-2 text-xs font-bold uppercase text-slate-500 transition-all hover:bg-slate-50 hover:cursor-pointer"><Undo2 size={16} />{isViewMode ? "Back" : "Discard"}</button>{!isViewMode && <button type="submit" disabled={saving} className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700 disabled:opacity-70 hover:cursor-pointer"><Save size={16} />{saving ? "Saving..." : isEditMode ? "Update now" : "Save now"}</button>}</div></div>
    {(errorMessage || lookupError) && <div className="mb-6 space-y-2">{errorMessage && <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">{errorMessage}</div>}{lookupError && <div className="rounded-xl border border-amber-100 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-700">Employee lookup: {lookupError}</div>}</div>}
    <div className="mx-auto grid grid-cols-1 gap-8 lg:grid-cols-12"><div className="space-y-6 lg:col-span-8"><div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50"><div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4"><div className="rounded-lg bg-blue-50 p-2 text-accent-blue"><UserCheck size={18} /></div><div><h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Employee Confirmation Information</h3><p className="text-xs text-slate-500">Set employee confirmation date, status and remarks.</p></div></div><div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      <div><label className={labelClasses}>Employee *</label><SelectField disabled={isViewMode || saving} required value={formData.employeeId} onChange={(v) => updateForm("employeeId", v)} searchable options={resolvedEmployees} placeholder="Select Employee" /></div>
      <div><label className={labelClasses}>Confirmation Date *</label><input type="date" disabled={isViewMode || saving} required className={inputClasses} value={formData.confirmationDate} onChange={(e) => updateForm("confirmationDate", e.target.value)} /></div>
      <div><label className={labelClasses}>Status *</label><SelectField disabled={isViewMode || saving} required value={formData.status} onChange={(v) => updateForm("status", v)} options={hrSelectOptions.confirmationStatuses} placeholder="Select Status" /></div>
      <div className="md:col-span-2"><label className={labelClasses}>Remarks</label><textarea disabled={isViewMode || saving} rows={4} className={`${inputClasses} resize-none`} value={formData.remarks} onChange={(e) => updateForm("remarks", e.target.value)} /></div>
    </div></div></div><div className="space-y-6 lg:col-span-4"><div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50"><div className="mb-3 flex items-center gap-2"><UserCheck size={18} className="text-accent-blue" /><h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Confirmation Setup</h3></div><p className="text-xs leading-relaxed text-slate-500">Confirmation records complete employee probation and employment status history.</p></div></div></div>
  </form>;
}

function SelectField({ disabled, required, value, onChange, options, placeholder, searchable,
}: {
  disabled?: boolean; required?: boolean; value: string; onChange: (value: string) => void; options: HrSelectOption[]; placeholder: string; searchable?: boolean;
}) {
  return (
    <div className="relative">
      {searchable ? (
        <SearchableSelect disabled={disabled} required={required} value={value} onChange={(event) => onChange(event.target.value)} className={`${inputClasses} appearance-none pr-10`}>
          <option value="">{placeholder}</option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>{option.label}{option.meta ? ` — ${option.meta}` : ""}</option>
          ))}
        </SearchableSelect>
      ) : (
        <select disabled={disabled} required={required} value={value} onChange={(event) => onChange(event.target.value)} className={`${inputClasses} appearance-none pr-10`}>
          <option value="">{placeholder}</option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>{option.label}{option.meta ? ` — ${option.meta}` : ""}</option>
          ))}
        </select>
      )}
      <ChevronDown size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
    </div>
  );
}
