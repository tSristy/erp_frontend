"use client";
import SearchableSelect from "@/components/ui/SearchableSelect";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, GitBranch, Save, Settings2, Undo2 } from "lucide-react";
import type { InventorySelectOption } from "@/types/inventory/inventory";
import { buildBranchPayload, createBranch, emptyBranchFormData, getBranchById, updateBranch } from "@/services/organizations/branch-service";
import { fetchCompanyOptions } from "@/services/organizations/company-service";
import type { BranchFormData } from "@/types/organizations/branch";

type ManageMode = "create" | "edit" | "view";
type BranchFormProps = { mode?: ManageMode; id?: string | null; };

const simpleInputClasses =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";
const labelClasses =
  "mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500";

export default function BranchForm({ mode = "create", id = null }: BranchFormProps) {
  const router = useRouter();
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";
  const [formData, setFormData] = useState<BranchFormData>(emptyBranchFormData);
  const [companyOptions, setCompanyOptions] = useState<InventorySelectOption[]>([]);
  const [companyOptionsLoading, setCompanyOptionsLoading] = useState(true);
  const [companyOptionsError, setCompanyOptionsError] = useState("");
  const [loading, setLoading] = useState(isEditMode || isViewMode);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadOptions() {
      try {
        setCompanyOptionsLoading(true);
        setCompanyOptionsError("");
        const companies = await fetchCompanyOptions();
        if (!cancelled) setCompanyOptions(companies);
      } catch (error) {
        console.error("Failed to fetch company options:", error);
        if (!cancelled) {
          setCompanyOptions([]);
          setCompanyOptionsError(
            error instanceof Error ? error.message : "Failed to load companies.",
          );
        }
      } finally {
        if (!cancelled) setCompanyOptionsLoading(false);
      }
    }

    loadOptions();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadBranch() {
      if (!isEditMode && !isViewMode) {
        setFormData({ ...emptyBranchFormData });
        setLoading(false);
        return;
      }

      if (!id) {
        setErrorMessage("Branch ID is required to load this record.");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setErrorMessage("");
        const record = await getBranchById(id);
        if (!cancelled) setFormData(record);
      } catch (error) {
        console.error("Failed to load branch:", error);
        if (!cancelled) setErrorMessage(error instanceof Error ? error.message : "Failed to load branch.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadBranch();
    return () => { cancelled = true; };
  }, [id, isEditMode, isViewMode]);

  const set = (field: Partial<BranchFormData>) => setFormData((prev) => ({ ...prev, ...field }));

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isViewMode) { router.back(); return; }

    try {
      setSaving(true);
      setErrorMessage("");
      const payload = buildBranchPayload(formData);
      if (isEditMode) {
        if (!id) throw new Error("Branch ID is required to update this record.");
        await updateBranch(id, payload);
      } else {
        await createBranch(payload);
      }
      router.push("/organizations/branches");
      router.refresh();
    } catch (error) {
      console.error(isEditMode ? "Failed to update branch:" : "Failed to create branch:", error);
      setErrorMessage(error instanceof Error ? error.message : isEditMode ? "Failed to update branch." : "Failed to create branch.");
    } finally {
      setSaving(false);
    }
  };

  const pageTitle = isViewMode ? "View Branch" : isEditMode ? "Edit Branch" : "Create New Branch";

  if (loading) {
    return <div className="min-h-screen bg-white p-10 font-sans"><div className="py-5"><div className="z-50 h-1 w-full overflow-hidden bg-gray-200"><div className="h-full animate-linear-loading bg-blue-100" /></div><div className="animate-pulse py-20 text-center text-sm text-slate-400">Loading branch...</div></div></div>;
  }

  return (
    <form onSubmit={handleSubmit} className="min-h-screen bg-white px-10 pb-10 font-sans">
      <div className="sticky left-0 right-0 top-0 z-10 mx-auto flex items-center justify-between bg-white py-10">
        <div><h1 className="text-xl font-semibold tracking-tight text-slate-900">{pageTitle}</h1><p className="text-xs font-medium text-slate-500">Organization Management · Branch</p></div>
        <div className="flex items-center gap-3"><button type="button" onClick={() => router.back()} className="flex items-center gap-2 rounded-lg px-5 py-2 text-xs font-bold uppercase text-slate-500 transition-all hover:bg-slate-50 hover:cursor-pointer"><Undo2 size={16} /> {isViewMode ? "Back" : "Discard"}</button>{!isViewMode && <button type="submit" disabled={saving || companyOptionsLoading} className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-70 hover:cursor-pointer"><Save size={16} /> {saving ? "Saving..." : isEditMode ? "Update now" : "Save now"}</button>}</div>
      </div>

      {errorMessage && <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">{errorMessage}</div>}
      {companyOptionsError && <div className="mb-6 rounded-xl border border-amber-100 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-700">{companyOptionsError}</div>}

      <div className="mx-auto grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
            <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4"><div className="rounded-lg bg-blue-50 p-2 text-accent-blue"><GitBranch size={18} /></div><h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Branch Profile</h3></div>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div><label className={labelClasses}>Branch Code</label><input disabled={isViewMode || saving} required className={simpleInputClasses} placeholder="BR-001" value={formData.code} onChange={(e) => set({ code: e.target.value })} /></div>
              <div><label className={labelClasses}>Company</label><SearchableSelect disabled={isViewMode || saving || companyOptionsLoading} required className={simpleInputClasses} value={formData.company} onChange={(e) => set({ company: e.target.value })}><option value="">{companyOptionsLoading ? "Loading companies..." : "Select company"}</option>{formData.company && !companyOptions.some((item) => item.value === formData.company) && <option value={formData.company}>Company #{formData.company}</option>}{companyOptions.map((item) => <option key={item.value} value={item.value}>{item.label}{item.meta ? ` · ${item.meta}` : ""}</option>)}</SearchableSelect></div>
              <div><label className={labelClasses}>Branch Name</label><input disabled={isViewMode || saving} required className={simpleInputClasses} placeholder="Dhaka Branch" value={formData.name} onChange={(e) => set({ name: e.target.value })} /></div>
              <div><label className={labelClasses}>Short Name</label><input disabled={isViewMode || saving} className={simpleInputClasses} placeholder="DHK" value={formData.shortName} onChange={(e) => set({ shortName: e.target.value })} /></div>
              <div><label className={labelClasses}>Branch Type</label><input disabled={isViewMode || saving} className={simpleInputClasses} placeholder="Regional Office" value={formData.branchType} onChange={(e) => set({ branchType: e.target.value })} /></div>
              <div><label className={labelClasses}>Email</label><input disabled={isViewMode || saving} type="email" className={simpleInputClasses} placeholder="branch@company.com" value={formData.email} onChange={(e) => set({ email: e.target.value })} /></div>
              <div><label className={labelClasses}>Phone</label><input disabled={isViewMode || saving} type="tel" className={simpleInputClasses} placeholder="+880 2 000000" value={formData.phone} onChange={(e) => set({ phone: e.target.value })} /></div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
            <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4"><div className="rounded-lg bg-blue-50 p-2 text-accent-blue"><Building2 size={18} /></div><h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Branch Address</h3></div>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div><label className={labelClasses}>Country</label><input disabled={isViewMode || saving} className={simpleInputClasses} placeholder="Bangladesh" value={formData.country} onChange={(e) => set({ country: e.target.value })} /></div>
              <div><label className={labelClasses}>City</label><input disabled={isViewMode || saving} className={simpleInputClasses} placeholder="Dhaka" value={formData.city} onChange={(e) => set({ city: e.target.value })} /></div>
              <div><label className={labelClasses}>Zip Code</label><input disabled={isViewMode || saving} className={simpleInputClasses} placeholder="1207" value={formData.zipCode} onChange={(e) => set({ zipCode: e.target.value })} /></div>
              <div />
              <div className="md:col-span-2"><label className={labelClasses}>Address</label><textarea disabled={isViewMode || saving} rows={4} className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500" placeholder="Branch address" value={formData.address} onChange={(e) => set({ address: e.target.value })} /></div>
            </div>
          </div>
        </div>

        <div className="space-y-6 lg:col-span-4"><div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50"><div className="mb-6 flex items-center gap-2"><Settings2 size={18} className="text-accent-blue" /><h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Configuration</h3></div><div className="space-y-3"><label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-4 transition-all hover:bg-white"><div><p className="text-xs font-bold uppercase tracking-tighter text-slate-700">Active</p></div><input disabled={isViewMode || saving} type="checkbox" className="h-5 w-5 rounded-md border-slate-300 accent-accent-blue disabled:cursor-not-allowed" checked={formData.active} onChange={(e) => set({ active: e.target.checked })} /></label><label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-4 transition-all hover:bg-white"><div><p className="text-xs font-bold uppercase tracking-tighter text-slate-700">Head Office</p></div><input disabled={isViewMode || saving} type="checkbox" className="h-5 w-5 rounded-md border-slate-300 accent-accent-blue disabled:cursor-not-allowed" checked={formData.headOffice} onChange={(e) => set({ headOffice: e.target.checked })} /></label></div></div><div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50"><div className="mb-6 flex items-center gap-2"><GitBranch size={18} className="text-accent-blue" /><h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Assignment</h3></div><div className="space-y-3"><div className="rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-3"><span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Mode</span><p className="mt-1 text-xs font-semibold text-slate-700">{mode.toUpperCase()}</p></div><div className="rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-3"><span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Record ID</span><p className="mt-1 text-xs font-semibold text-slate-700">{id ?? "New"}</p></div><div className="rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-3"><span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Company</span><p className="mt-1 text-xs font-semibold text-slate-700">{companyOptions.find((item) => item.value === formData.company)?.label || formData.company || "Not selected"}</p></div></div></div></div>
      </div>
    </form>
  );
}
