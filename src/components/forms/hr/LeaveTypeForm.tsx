"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, ChevronDown, Save, Undo2 } from "lucide-react";
import type { LeaveTypeFormData } from "@/types/hr/leave-type";
import type { HrFormMode, HrSelectOption } from "@/types/hr/hr";
import { hrSelectOptions } from "@/services/hr/hr-service";
import {
  buildLeaveTypePayload,
  createLeaveType,
  emptyLeaveTypeFormData,
  getLeaveTypeById,
  updateLeaveType,
} from "@/services/hr/leave-type-service";

type LeaveTypeFormProps = { mode?: HrFormMode; id?: string | null };
const inputClasses = "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";
const labelClasses = "mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500";

export default function LeaveTypeForm({ mode = "create", id = null }: LeaveTypeFormProps) {
  const router = useRouter();
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";
  const [formData, setFormData] = useState<LeaveTypeFormData>({ ...emptyLeaveTypeFormData });
  const [loading, setLoading] = useState(isEditMode || isViewMode);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const pageTitle = useMemo(() => isViewMode ? "View Leave Type" : isEditMode ? "Edit Leave Type" : "Create New Leave Type", [isEditMode, isViewMode]);

  useEffect(() => {
    let cancelled = false;
    async function loadRecord() {
      if (!isEditMode && !isViewMode) { setLoading(false); return; }
      if (!id) { setErrorMessage("Leave type ID is required to load this record."); setLoading(false); return; }
      try {
        setLoading(true); setErrorMessage("");
        const record = await getLeaveTypeById(id);
        if (!cancelled) setFormData(record);
      } catch (error) {
        if (!cancelled) setErrorMessage(error instanceof Error ? error.message : "Failed to load leave type.");
      } finally { if (!cancelled) setLoading(false); }
    }
    void loadRecord();
    return () => { cancelled = true; };
  }, [id, isEditMode, isViewMode]);

  const updateForm = <K extends keyof LeaveTypeFormData>(key: K, value: LeaveTypeFormData[K]) => setFormData((previous) => ({ ...previous, [key]: value }));
  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isViewMode) { router.back(); return; }
    try {
      setSaving(true); setErrorMessage("");
      const payload = buildLeaveTypePayload(formData);
      if (isEditMode) { if (!id) throw new Error("Leave type ID is required to update this record."); await updateLeaveType(id, payload); }
      else await createLeaveType(payload);
      router.push("/hr/leavetype"); router.refresh();
    } catch (error) { setErrorMessage(error instanceof Error ? error.message : "Failed to save leave type."); }
    finally { setSaving(false); }
  };

  if (loading) return <div className="min-h-screen bg-white p-10 font-sans"><div className="animate-pulse py-20 text-center text-sm text-slate-400">Loading leave type...</div></div>;

  return <form onSubmit={handleSubmit} className="min-h-screen bg-white px-10 pb-36 font-sans">
    <div className="sticky left-0 right-0 top-0 z-10 mx-auto flex items-center justify-between bg-white py-10"><div><h1 className="text-xl font-semibold tracking-tight text-slate-900">{pageTitle}</h1><p className="text-xs font-medium text-slate-500">HR Management · Leave Type</p></div><div className="flex items-center gap-3"><button type="button" onClick={() => router.back()} className="flex items-center gap-2 rounded-lg px-5 py-2 text-xs font-bold uppercase text-slate-500 hover:bg-slate-50 hover:cursor-pointer"><Undo2 size={16}/>{isViewMode ? "Back" : "Discard"}</button>{!isViewMode && <button type="submit" disabled={saving} className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white disabled:opacity-60 hover:cursor-pointer"><Save size={16}/>{saving ? "Saving..." : isEditMode ? "Update now" : "Save now"}</button>}</div></div>
    {errorMessage && <div className="mx-auto mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">{errorMessage}</div>}
    <div className="mx-auto grid grid-cols-1 gap-8 lg:grid-cols-12"><div className="space-y-6 lg:col-span-8"><div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50"><div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4"><div className="rounded-lg bg-blue-50 p-2 text-accent-blue"><CalendarDays size={18}/></div><div><h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Leave Type Information</h3><p className="text-xs text-slate-500">Set leave type name, category, days and description.</p></div></div><div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      <div><label className={labelClasses}>Name *</label><input type="text" disabled={isViewMode || saving} required className={inputClasses} placeholder="Casual Leave" value={formData.name} onChange={(e) => updateForm("name", e.target.value)}/></div>
      <div><label className={labelClasses}>Type *</label><SelectField disabled={isViewMode || saving} required value={formData.type} onChange={(v) => updateForm("type", v)} options={hrSelectOptions.leaveTypeCategories} placeholder="Select Leave Category"/></div>
      <div><label className={labelClasses}>Days *</label><input type="number" min="0" step="1" disabled={isViewMode || saving} required className={inputClasses} value={formData.days} onChange={(e) => updateForm("days", e.target.value)}/></div>
      <div className="md:col-span-2"><label className={labelClasses}>Description</label><textarea disabled={isViewMode || saving} rows={4} className={`${inputClasses} resize-none`} value={formData.description} onChange={(e) => updateForm("description", e.target.value)}/></div>
    </div></div></div><div className="space-y-6 lg:col-span-4"><div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50"><div className="mb-3 flex items-center gap-2"><CalendarDays size={18} className="text-accent-blue"/><h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Leave Type Setup</h3></div><p className="text-xs leading-relaxed text-slate-500">Leave type setup is used by leave applications and leave balance records.</p></div></div></div>
  </form>;
}

function SelectField({ disabled, required, value, onChange, options, placeholder }: { disabled?: boolean; required?: boolean; value: string; onChange: (value: string) => void; options: HrSelectOption[]; placeholder: string }) {
  return <div className="relative"><select disabled={disabled} required={required} value={value} onChange={(e) => onChange(e.target.value)} className={`${inputClasses} appearance-none pr-10`}><option value="">{placeholder}</option>{options.map((option) => <option key={option.value} value={option.value}>{option.label}{option.meta ? ` — ${option.meta}` : ""}</option>)}</select><ChevronDown size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400"/></div>;
}
