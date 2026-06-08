"use client";

import React, { useMemo, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Building2, Save, Settings2, Undo2 } from "lucide-react";
import { findCompany } from "@/services/organizations/organization-service";
import type { CompanyRecord } from "@/types/organizations/organization";

const simpleInputClasses =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:bg-slate-50 disabled:text-slate-500";
const labelClasses =
  "mb-1.5 ml-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500";

const emptyCompanyRecord: CompanyRecord = {
  id: 0,
  code: "",
  name: "",
  shortName: "",
  email: "",
  phone: "",
  mobile: "",
  website: "",
  country: "",
  division: "",
  district: "",
  city: "",
  zipCode: "",
  address: "",
  taxNumber: "",
  vatNumber: "",
  tradeLicenseNo: "",
  currencyCode: "",
  timezone: "",
  languageCode: "",
  logoUrl: "",
  active: true,
  startDate: "",
  endDate: "",
};

export default function CompanyDetailsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const params = useParams<{ id: string }>();
  const mode = searchParams.get("mode") ?? "edit";
  const id = params.id;
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";
  const initialRecord = useMemo(() => findCompany(id) ?? emptyCompanyRecord, [id]);
  const [formData, setFormData] = useState<CompanyRecord>(initialRecord);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    if (isViewMode) {
      router.back();
      return;
    }

    console.log("Submitting Company to backend:", formData);
    router.push("/organizations/company");
  };

  return (
    <form onSubmit={handleSubmit} className="min-h-screen bg-white px-10 pb-10 font-sans">
      <div className="sticky left-0 right-0 top-0 z-10 mx-auto flex items-center justify-between bg-white py-10">
        <div className="flex items-center gap-4">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">
              {isViewMode ? "View Company" : isEditMode ? "Edit Company" : "Create New Company"}
            </h1>
            <p className="text-xs font-medium text-slate-500">
              Organization Management
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="flex items-center gap-2 rounded-lg px-5 py-2 text-xs font-bold uppercase text-slate-500 transition-all hover:bg-slate-50"
          >
            <Undo2 size={16} /> {isViewMode ? "Back" : "Discard"}
          </button>
          {!isViewMode && (
            <button
              type="submit"
              className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700"
            >
              <Save size={16} /> {isEditMode ? "Update now" : "Save now"}
            </button>
          )}
        </div>
      </div>

      <div className="mx-auto grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
            <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
              <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
                <Building2 size={18} />
              </div>
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                Company Profile
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <label className={labelClasses}>Company Code</label>
                <input disabled={isViewMode} className={simpleInputClasses} placeholder="COMP-001" value={formData.code} onChange={(event) => setFormData({ ...formData, code: event.target.value })} />
              </div>
              <div>
                <label className={labelClasses}>Company Name</label>
                <input disabled={isViewMode} className={simpleInputClasses} placeholder="Technobangla Limited" value={formData.name} onChange={(event) => setFormData({ ...formData, name: event.target.value })} />
              </div>
              <div>
                <label className={labelClasses}>Short Name</label>
                <input disabled={isViewMode} className={simpleInputClasses} placeholder="TBL" value={formData.shortName} onChange={(event) => setFormData({ ...formData, shortName: event.target.value })} />
              </div>
              <div>
                <label className={labelClasses}>Website</label>
                <input disabled={isViewMode} type="url" className={simpleInputClasses} placeholder="https://example.com" value={formData.website} onChange={(event) => setFormData({ ...formData, website: event.target.value })} />
              </div>
              <div>
                <label className={labelClasses}>Email</label>
                <input disabled={isViewMode} type="email" className={simpleInputClasses} placeholder="info@company.com" value={formData.email} onChange={(event) => setFormData({ ...formData, email: event.target.value })} />
              </div>
              <div>
                <label className={labelClasses}>Phone</label>
                <input disabled={isViewMode} type="tel" className={simpleInputClasses} placeholder="+880 2 000000" value={formData.phone} onChange={(event) => setFormData({ ...formData, phone: event.target.value })} />
              </div>
              <div>
                <label className={labelClasses}>Mobile</label>
                <input disabled={isViewMode} type="tel" className={simpleInputClasses} placeholder="+880 1XXXXXXXXX" value={formData.mobile} onChange={(event) => setFormData({ ...formData, mobile: event.target.value })} />
              </div>
              <div>
                <label className={labelClasses}>Logo URL</label>
                <input disabled={isViewMode} type="url" className={simpleInputClasses} placeholder="https://cdn.example.com/logo.png" value={formData.logoUrl} onChange={(event) => setFormData({ ...formData, logoUrl: event.target.value })} />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
            <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
              <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
                <Building2 size={18} />
              </div>
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                Address and Locale
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <label className={labelClasses}>Country</label>
                <input disabled={isViewMode} className={simpleInputClasses} placeholder="Bangladesh" value={formData.country} onChange={(event) => setFormData({ ...formData, country: event.target.value })} />
              </div>
              <div>
                <label className={labelClasses}>Division</label>
                <input disabled={isViewMode} className={simpleInputClasses} placeholder="Dhaka" value={formData.division} onChange={(event) => setFormData({ ...formData, division: event.target.value })} />
              </div>
              <div>
                <label className={labelClasses}>District</label>
                <input disabled={isViewMode} className={simpleInputClasses} placeholder="Dhaka" value={formData.district} onChange={(event) => setFormData({ ...formData, district: event.target.value })} />
              </div>
              <div>
                <label className={labelClasses}>City</label>
                <input disabled={isViewMode} className={simpleInputClasses} placeholder="Dhaka" value={formData.city} onChange={(event) => setFormData({ ...formData, city: event.target.value })} />
              </div>
              <div>
                <label className={labelClasses}>Zip Code</label>
                <input disabled={isViewMode} className={simpleInputClasses} placeholder="1207" value={formData.zipCode} onChange={(event) => setFormData({ ...formData, zipCode: event.target.value })} />
              </div>
              <div>
                <label className={labelClasses}>Currency Code</label>
                <select disabled={isViewMode} className={simpleInputClasses} value={formData.currencyCode} onChange={(event) => setFormData({ ...formData, currencyCode: event.target.value })}>
                  <option value="">Select currency</option>
                  <option value="BDT">BDT</option>
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                  <option value="GBP">GBP</option>
                </select>
              </div>
              <div>
                <label className={labelClasses}>Timezone</label>
                <select disabled={isViewMode} className={simpleInputClasses} value={formData.timezone} onChange={(event) => setFormData({ ...formData, timezone: event.target.value })}>
                  <option value="">Select timezone</option>
                  <option value="Asia/Dhaka">Asia/Dhaka</option>
                  <option value="UTC">UTC</option>
                  <option value="Asia/Kolkata">Asia/Kolkata</option>
                </select>
              </div>
              <div>
                <label className={labelClasses}>Language Code</label>
                <select disabled={isViewMode} className={simpleInputClasses} value={formData.languageCode} onChange={(event) => setFormData({ ...formData, languageCode: event.target.value })}>
                  <option value="">Select language</option>
                  <option value="en">en</option>
                  <option value="bn">bn</option>
                  <option value="en-GB">en-GB</option>
                </select>
              </div>
              <div className="md:col-span-2">
                <label className={labelClasses}>Address</label>
                <textarea disabled={isViewMode} rows={4} className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:bg-slate-50 disabled:text-slate-500" placeholder="Full company address" value={formData.address} onChange={(event) => setFormData({ ...formData, address: event.target.value })} />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
            <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
              <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
                <Settings2 size={18} />
              </div>
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                Compliance and Period
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <label className={labelClasses}>Tax Number</label>
                <input disabled={isViewMode} className={simpleInputClasses} placeholder="Enter tax number" value={formData.taxNumber} onChange={(event) => setFormData({ ...formData, taxNumber: event.target.value })} />
              </div>
              <div>
                <label className={labelClasses}>VAT Number</label>
                <input disabled={isViewMode} className={simpleInputClasses} placeholder="Enter VAT number" value={formData.vatNumber} onChange={(event) => setFormData({ ...formData, vatNumber: event.target.value })} />
              </div>
              <div>
                <label className={labelClasses}>Trade License No</label>
                <input disabled={isViewMode} className={simpleInputClasses} placeholder="Enter trade license number" value={formData.tradeLicenseNo} onChange={(event) => setFormData({ ...formData, tradeLicenseNo: event.target.value })} />
              </div>
              <div />
              <div>
                <label className={labelClasses}>Start Date</label>
                <input disabled={isViewMode} type="date" className={simpleInputClasses} value={formData.startDate} onChange={(event) => setFormData({ ...formData, startDate: event.target.value })} />
              </div>
              <div>
                <label className={labelClasses}>End Date</label>
                <input disabled={isViewMode} type="date" className={simpleInputClasses} value={formData.endDate} onChange={(event) => setFormData({ ...formData, endDate: event.target.value })} />
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
            <div className="mb-6 flex items-center gap-2">
              <Settings2 size={18} className="text-accent-blue" />
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                Configuration
              </h3>
            </div>

            <div className="space-y-3">
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-4 transition-all hover:bg-white">
                <div>
                  <p className="text-xs font-bold uppercase tracking-tighter text-slate-700">
                    Active
                  </p>
                </div>
                <input disabled={isViewMode} type="checkbox" className="h-5 w-5 rounded-md border-slate-300 accent-accent-blue" checked={formData.active} onChange={(event) => setFormData({ ...formData, active: event.target.checked })} />
              </label>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
            <div className="mb-6 flex items-center gap-2">
              <Building2 size={18} className="text-accent-blue" />
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                Lifecycle
              </h3>
            </div>

            <div className="space-y-3">
              <div className="rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Mode
                </span>
                <p className="mt-1 text-xs font-semibold text-slate-700">
                  {mode.toUpperCase()}
                </p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Record ID
                </span>
                <p className="mt-1 text-xs font-semibold text-slate-700">
                  {formData.id ? String(formData.id) : "New"}
                </p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Start Date
                </span>
                <p className="mt-1 text-xs font-semibold text-slate-700">
                  {formData.startDate || "Not set"}
                </p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  End Date
                </span>
                <p className="mt-1 text-xs font-semibold text-slate-700">
                  {formData.endDate || "Open ended"}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}
