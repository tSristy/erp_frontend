"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, Save, Settings2, Undo2 } from "lucide-react";
import {
  buildCompanyPayload,
  createCompany,
  emptyCompanyFormData,
  getCompanyById,
  updateCompany,
} from "@/services/organizations/company-service";
import type { CompanyFormData } from "@/types/organizations/company";

type ManageMode = "create" | "edit" | "view";
type CompanyFormProps = { mode?: ManageMode; id?: string | null };

const simpleInputClasses =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";
const labelClasses =
  "mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500";

export default function CompanyForm({ mode = "create", id = null }: CompanyFormProps) {
  const router = useRouter();
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";
  const [formData, setFormData] = useState<CompanyFormData>(emptyCompanyFormData);
  const [loading, setLoading] = useState(isEditMode || isViewMode);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadCompany() {
      if (!id || (!isEditMode && !isViewMode)) {
        setFormData(emptyCompanyFormData);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setErrorMessage("");
        const record = await getCompanyById(id);
        if (!cancelled) setFormData(record);
      } catch (error) {
        console.error("Failed to load company:", error);
        if (!cancelled) setErrorMessage(error instanceof Error ? error.message : "Failed to load company.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadCompany();
    return () => { cancelled = true; };
  }, [id, isEditMode, isViewMode]);

  const set = (field: Partial<CompanyFormData>) => setFormData((prev) => ({ ...prev, ...field }));

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isViewMode) {
      router.back();
      return;
    }

    if (isEditMode && !id) {
      setErrorMessage("Company ID is missing. Please return to the company list and open the record again.");
      return;
    }

    try {
      setSaving(true);
      setErrorMessage("");
      const payload = buildCompanyPayload(formData);

      if (isEditMode) {
        await updateCompany(id as string, payload);
      } else {
        await createCompany(payload);
      }

      router.push("/organizations/company");
      router.refresh();
    } catch (error) {
      console.error(isEditMode ? "Failed to update company:" : "Failed to create company:", error);
      setErrorMessage(
        error instanceof Error
          ? error.message
          : isEditMode
            ? "Failed to update company."
            : "Failed to create company.",
      );
    } finally {
      setSaving(false);
    }
  };

  const pageTitle = isViewMode ? "View Company" : isEditMode ? "Edit Company" : "Create New Company";

  if (loading) {
    return <div className="min-h-screen bg-white p-10 font-sans"><div className="py-5"><div className="z-50 h-1 w-full overflow-hidden bg-gray-200"><div className="h-full animate-linear-loading bg-blue-100" /></div><div className="animate-pulse py-20 text-center text-sm text-slate-400">Loading company...</div></div></div>;
  }

  return (
    <form onSubmit={handleSubmit} className="min-h-screen bg-white px-10 pb-10 font-sans">
      <div className="sticky left-0 right-0 top-0 z-10 mx-auto flex items-center justify-between bg-white py-10">
        <div><h1 className="text-xl font-semibold tracking-tight text-slate-900">{pageTitle}</h1><p className="text-xs font-medium text-slate-500">Organization Management · Company</p></div>
        <div className="flex items-center gap-3"><button type="button" onClick={() => router.back()} className="flex items-center gap-2 rounded-lg px-5 py-2 text-xs font-bold uppercase text-slate-500 transition-all hover:bg-slate-50 hover:cursor-pointer"><Undo2 size={16} /> {isViewMode ? "Back" : "Discard"}</button>{!isViewMode && <button type="submit" disabled={saving} className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-70 hover:cursor-pointer"><Save size={16} /> {saving ? "Saving..." : isEditMode ? "Update now" : "Save now"}</button>}</div>
      </div>

      {errorMessage && <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">{errorMessage}</div>}

      <div className="mx-auto grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
            <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4"><div className="rounded-lg bg-blue-50 p-2 text-accent-blue"><Building2 size={18} /></div><h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Company Profile</h3></div>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div><label className={labelClasses}>Company Code</label><input disabled={isViewMode || saving} required className={simpleInputClasses} placeholder="COMP-001" value={formData.code} onChange={(e) => set({ code: e.target.value })} /></div>
              <div><label className={labelClasses}>Company Name</label><input disabled={isViewMode || saving} required className={simpleInputClasses} placeholder="Technobangla Limited" value={formData.name} onChange={(e) => set({ name: e.target.value })} /></div>
              <div><label className={labelClasses}>Short Name</label><input disabled={isViewMode || saving} className={simpleInputClasses} placeholder="TBL" value={formData.shortName} onChange={(e) => set({ shortName: e.target.value })} /></div>
              <div><label className={labelClasses}>Website</label><input disabled={isViewMode || saving} type="url" className={simpleInputClasses} placeholder="https://example.com" value={formData.website} onChange={(e) => set({ website: e.target.value })} /></div>
              <div><label className={labelClasses}>Email</label><input disabled={isViewMode || saving} type="email" className={simpleInputClasses} placeholder="info@company.com" value={formData.email} onChange={(e) => set({ email: e.target.value })} /></div>
              <div><label className={labelClasses}>Phone</label><input disabled={isViewMode || saving} type="tel" className={simpleInputClasses} placeholder="+880 2 000000" value={formData.phone} onChange={(e) => set({ phone: e.target.value })} /></div>
              <div><label className={labelClasses}>Mobile</label><input disabled={isViewMode || saving} type="tel" className={simpleInputClasses} placeholder="+880 1XXXXXXXXX" value={formData.mobile} onChange={(e) => set({ mobile: e.target.value })} /></div>
              <div><label className={labelClasses}>Logo URL</label><input disabled={isViewMode || saving} type="url" className={simpleInputClasses} placeholder="https://cdn.example.com/logo.png" value={formData.logoUrl} onChange={(e) => set({ logoUrl: e.target.value })} /></div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
            <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4"><div className="rounded-lg bg-blue-50 p-2 text-accent-blue"><Building2 size={18} /></div><h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Address and Locale</h3></div>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div><label className={labelClasses}>Country</label><input disabled={isViewMode || saving} className={simpleInputClasses} placeholder="Bangladesh" value={formData.country} onChange={(e) => set({ country: e.target.value })} /></div>
              <div><label className={labelClasses}>Division</label><input disabled={isViewMode || saving} className={simpleInputClasses} placeholder="Dhaka" value={formData.division} onChange={(e) => set({ division: e.target.value })} /></div>
              <div><label className={labelClasses}>District</label><input disabled={isViewMode || saving} className={simpleInputClasses} placeholder="Dhaka" value={formData.district} onChange={(e) => set({ district: e.target.value })} /></div>
              <div><label className={labelClasses}>City</label><input disabled={isViewMode || saving} className={simpleInputClasses} placeholder="Dhaka" value={formData.city} onChange={(e) => set({ city: e.target.value })} /></div>
              <div><label className={labelClasses}>Zip Code</label><input disabled={isViewMode || saving} className={simpleInputClasses} placeholder="1207" value={formData.zipCode} onChange={(e) => set({ zipCode: e.target.value })} /></div>
              <div><label className={labelClasses}>Currency Code</label><select disabled={isViewMode || saving} className={simpleInputClasses} value={formData.currencyCode} onChange={(e) => set({ currencyCode: e.target.value })}><option value="">Select currency</option><option value="BDT">BDT</option><option value="USD">USD</option><option value="EUR">EUR</option><option value="GBP">GBP</option></select></div>
              <div><label className={labelClasses}>Timezone</label><select disabled={isViewMode || saving} className={simpleInputClasses} value={formData.timezone} onChange={(e) => set({ timezone: e.target.value })}><option value="">Select timezone</option><option value="Asia/Dhaka">Asia/Dhaka</option><option value="UTC">UTC</option><option value="Asia/Kolkata">Asia/Kolkata</option></select></div>
              <div><label className={labelClasses}>Language Code</label><select disabled={isViewMode || saving} className={simpleInputClasses} value={formData.languageCode} onChange={(e) => set({ languageCode: e.target.value })}><option value="">Select language</option><option value="en">en</option><option value="bn">bn</option><option value="en-GB">en-GB</option></select></div>
              <div className="md:col-span-2"><label className={labelClasses}>Address</label><textarea disabled={isViewMode || saving} rows={4} className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500" placeholder="Full company address" value={formData.address} onChange={(e) => set({ address: e.target.value })} /></div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
            <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4"><div className="rounded-lg bg-blue-50 p-2 text-accent-blue"><Settings2 size={18} /></div><h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Compliance and Period</h3></div>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div><label className={labelClasses}>Tax Number</label><input disabled={isViewMode || saving} className={simpleInputClasses} placeholder="Enter tax number" value={formData.taxNumber} onChange={(e) => set({ taxNumber: e.target.value })} /></div>
              <div><label className={labelClasses}>VAT Number</label><input disabled={isViewMode || saving} className={simpleInputClasses} placeholder="Enter VAT number" value={formData.vatNumber} onChange={(e) => set({ vatNumber: e.target.value })} /></div>
              <div><label className={labelClasses}>Trade License No</label><input disabled={isViewMode || saving} className={simpleInputClasses} placeholder="Enter trade license number" value={formData.tradeLicenseNo} onChange={(e) => set({ tradeLicenseNo: e.target.value })} /></div>
              <div />
              <div><label className={labelClasses}>Start Date</label><input disabled={isViewMode || saving} type="date" className={simpleInputClasses} value={formData.startDate} onChange={(e) => set({ startDate: e.target.value })} /></div>
              <div><label className={labelClasses}>End Date</label><input disabled={isViewMode || saving} type="date" className={simpleInputClasses} value={formData.endDate} onChange={(e) => set({ endDate: e.target.value })} /></div>
            </div>
          </div>
        </div>

        <div className="space-y-6 lg:col-span-4"><div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50"><div className="mb-6 flex items-center gap-2"><Settings2 size={18} className="text-accent-blue" /><h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Configuration</h3></div><label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-4 transition-all hover:bg-white"><div><p className="text-xs font-bold uppercase tracking-tighter text-slate-700">Active</p></div><input disabled={isViewMode || saving} type="checkbox" className="h-5 w-5 rounded-md border-slate-300 accent-accent-blue disabled:cursor-not-allowed" checked={formData.active} onChange={(e) => set({ active: e.target.checked })} /></label></div><div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50"><div className="mb-6 flex items-center gap-2"><Building2 size={18} className="text-accent-blue" /><h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Lifecycle</h3></div><div className="space-y-3"><div className="rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-3"><span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Mode</span><p className="mt-1 text-xs font-semibold text-slate-700">{mode.toUpperCase()}</p></div><div className="rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-3"><span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Record ID</span><p className="mt-1 text-xs font-semibold text-slate-700">{id ?? "New"}</p></div><div className="rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-3"><span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Start Date</span><p className="mt-1 text-xs font-semibold text-slate-700">{formData.startDate || "Not set"}</p></div><div className="rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-3"><span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">End Date</span><p className="mt-1 text-xs font-semibold text-slate-700">{formData.endDate || "Open ended"}</p></div></div></div></div>
      </div>
    </form>
  );
}
