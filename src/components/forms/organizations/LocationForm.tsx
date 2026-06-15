"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { MapPinned, Save, Settings2, Undo2 } from "lucide-react";
import { findLocation, locationRecords, locationTypes } from "@/services/organizations/organization-service";
import type { LocationRecord } from "@/types/organizations/organization";

type ManageMode = "create" | "edit" | "view";
type LocationFormProps = { mode?: ManageMode; id?: string | null };

const simpleInputClasses =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:bg-slate-50 disabled:text-slate-500";
const labelClasses =
  "mb-1.5 ml-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500";

const emptyLocationRecord: LocationRecord = {
  id: 0, code: "", name: "", type: "", active: true, pickable: true, receivable: true,
  dispatchable: true, quarantine: false, damageLocation: false, returnLocation: false,
  sequenceNo: "", maxWeight: "", maxVolume: "", currentCapacity: "", remarks: "", parent: "",
};

export default function LocationForm({ mode = "create", id = null }: LocationFormProps) {
  const router = useRouter();
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";
  const [formData, setFormData] = useState<LocationRecord>(() =>
    mode === "create" || !id ? emptyLocationRecord : (findLocation(id) ?? emptyLocationRecord),
  );

  const set = (field: Partial<LocationRecord>) => setFormData((prev) => ({ ...prev, ...field }));

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (isViewMode) { router.back(); return; }
    console.log("Submitting Location to backend:", formData);
    router.push("/organizations/location");
  };

  const pageTitle = isViewMode ? "View Location" : isEditMode ? "Edit Location" : "Create New Location";

  const toggleCheckbox = (label: string, checked: boolean, disabled: boolean, onChange: (v: boolean) => void) => (
    <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-4 transition-all hover:bg-white">
      <div><p className="text-xs font-bold uppercase tracking-tighter text-slate-700">{label}</p></div>
      <input type="checkbox" disabled={disabled} className="h-5 w-5 rounded-md border-slate-300 accent-accent-blue" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );

  return (
    <form onSubmit={handleSubmit} className="min-h-screen bg-white px-10 pb-10 font-sans">
      <div className="sticky left-0 right-0 top-0 z-10 mx-auto flex items-center justify-between bg-white py-10">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">{pageTitle}</h1>
          <p className="text-xs font-medium text-slate-500">Organization Management</p>
        </div>
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => router.back()} className="flex items-center gap-2 rounded-lg px-5 py-2 text-xs font-bold uppercase text-slate-500 transition-all hover:bg-slate-50">
            <Undo2 size={16} /> {isViewMode ? "Back" : "Discard"}
          </button>
          {!isViewMode && (
            <button type="submit" className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700">
              <Save size={16} /> {isEditMode ? "Update now" : "Save now"}
            </button>
          )}
        </div>
      </div>

      <div className="mx-auto grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
            <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
              <div className="rounded-lg bg-blue-50 p-2 text-accent-blue"><MapPinned size={18} /></div>
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Location Profile</h3>
            </div>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div><label className={labelClasses}>Location Code</label><input disabled={isViewMode} className={simpleInputClasses} placeholder="LOC-001" value={formData.code} onChange={(e) => set({ code: e.target.value })} /></div>
              <div><label className={labelClasses}>Location Name</label><input disabled={isViewMode} className={simpleInputClasses} placeholder="Aisle A1" value={formData.name} onChange={(e) => set({ name: e.target.value })} /></div>
              <div>
                <label className={labelClasses}>Location Type</label>
                <select disabled={isViewMode} className={simpleInputClasses} value={formData.type} onChange={(e) => set({ type: e.target.value })}>
                  <option value="">Select type</option>
                  {locationTypes.map((item) => <option key={item} value={item}>{item}</option>)}
                </select>
              </div>
              <div>
                <label className={labelClasses}>Parent Location</label>
                <select disabled={isViewMode} className={simpleInputClasses} value={formData.parent} onChange={(e) => set({ parent: e.target.value })}>
                  <option value="">No parent</option>
                  {locationRecords.map((item) => <option key={item.id} value={item.name}>{item.name}</option>)}
                </select>
              </div>
              <div><label className={labelClasses}>Sequence No</label><input disabled={isViewMode} type="number" className={simpleInputClasses} placeholder="10" value={formData.sequenceNo} onChange={(e) => set({ sequenceNo: e.target.value })} /></div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
            <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
              <div className="rounded-lg bg-blue-50 p-2 text-accent-blue"><Settings2 size={18} /></div>
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Capacity and Notes</h3>
            </div>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div><label className={labelClasses}>Max Weight</label><input disabled={isViewMode} type="number" className={simpleInputClasses} placeholder="0.00" value={formData.maxWeight} onChange={(e) => set({ maxWeight: e.target.value })} /></div>
              <div><label className={labelClasses}>Max Volume</label><input disabled={isViewMode} type="number" className={simpleInputClasses} placeholder="0.00" value={formData.maxVolume} onChange={(e) => set({ maxVolume: e.target.value })} /></div>
              <div><label className={labelClasses}>Current Capacity</label><input disabled={isViewMode} type="number" className={simpleInputClasses} placeholder="0.00" value={formData.currentCapacity} onChange={(e) => set({ currentCapacity: e.target.value })} /></div>
              <div />
              <div className="md:col-span-2">
                <label className={labelClasses}>Remarks</label>
                <textarea disabled={isViewMode} rows={5} className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:bg-slate-50 disabled:text-slate-500" placeholder="Operational notes for this location" value={formData.remarks} onChange={(e) => set({ remarks: e.target.value })} />
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
            <div className="mb-6 flex items-center gap-2">
              <Settings2 size={18} className="text-accent-blue" />
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Movement Rules</h3>
            </div>
            <div className="space-y-3">
              {toggleCheckbox("Active", formData.active, isViewMode, (v) => set({ active: v }))}
              {toggleCheckbox("Pickable", formData.pickable, isViewMode, (v) => set({ pickable: v }))}
              {toggleCheckbox("Receivable", formData.receivable, isViewMode, (v) => set({ receivable: v }))}
              {toggleCheckbox("Dispatchable", formData.dispatchable, isViewMode, (v) => set({ dispatchable: v }))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
            <div className="mb-6 flex items-center gap-2">
              <MapPinned size={18} className="text-accent-blue" />
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Special Flags</h3>
            </div>
            <div className="space-y-3">
              {toggleCheckbox("Quarantine", formData.quarantine, isViewMode, (v) => set({ quarantine: v }))}
              {toggleCheckbox("Damage Location", formData.damageLocation, isViewMode, (v) => set({ damageLocation: v }))}
              {toggleCheckbox("Return Location", formData.returnLocation, isViewMode, (v) => set({ returnLocation: v }))}
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}
