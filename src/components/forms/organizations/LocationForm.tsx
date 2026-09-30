"use client";
import SearchableSelect from "@/components/ui/SearchableSelect";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { MapPinned, Save, Settings2, Undo2 } from "lucide-react";
import type { InventorySelectOption } from "@/types/inventory/inventory";
import { fetchWarehouseOptions } from "@/services/inventory/warehouse-service";
import { buildLocationPayload, createLocation, emptyLocationFormData, fetchLocationOptions, getLocationById, locationTypes, updateLocation } from "@/services/organizations/location-service";
import type { LocationFormData } from "@/types/organizations/location";

type ManageMode = "create" | "edit" | "view";
type LocationFormProps = { mode?: ManageMode; id?: string | null; };

const simpleInputClasses =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";
const labelClasses =
  "mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500";

export default function LocationForm({ mode = "create", id = null }: LocationFormProps) {
  const router = useRouter();
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";
  const [formData, setFormData] = useState<LocationFormData>(emptyLocationFormData);
  const [warehouseOptions, setWarehouseOptions] = useState<InventorySelectOption[]>([]);
  const [parentOptions, setParentOptions] = useState<InventorySelectOption[]>([]);
  const [loading, setLoading] = useState(isEditMode || isViewMode);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadOptions() {
      try {
        const warehouses = await fetchWarehouseOptions();
        if (!cancelled) setWarehouseOptions(warehouses);
      } catch (error) {
        console.error("Failed to fetch warehouse options:", error);
      }

      try {
        const parents = await fetchLocationOptions();
        if (!cancelled) {
          setParentOptions(id ? parents.filter((item) => item.value !== String(id)) : parents);
        }
      } catch (error) {
        console.error("Failed to fetch parent location options:", error);
        if (!cancelled) setParentOptions([]);
      }
    }

    loadOptions();
    return () => { cancelled = true; };
  }, [id]);

  useEffect(() => {
    let cancelled = false;

    async function loadLocation() {
      if (!id || (!isEditMode && !isViewMode)) {
        setFormData(emptyLocationFormData);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setErrorMessage("");
        const record = await getLocationById(id);
        if (!cancelled) setFormData(record);
      } catch (error) {
        console.error("Failed to load location:", error);
        if (!cancelled) setErrorMessage(error instanceof Error ? error.message : "Failed to load location.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadLocation();
    return () => { cancelled = true; };
  }, [id, isEditMode, isViewMode]);

  const set = (field: Partial<LocationFormData>) => setFormData((prev) => ({ ...prev, ...field }));

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isViewMode) { router.back(); return; }

    try {
      setSaving(true);
      setErrorMessage("");
      const payload = buildLocationPayload(formData);
      if (isEditMode && id) await updateLocation(id, payload);
      else await createLocation(payload);
      router.push("/organizations/location");
      router.refresh();
    } catch (error) {
      console.error(isEditMode ? "Failed to update location:" : "Failed to create location:", error);
      setErrorMessage(error instanceof Error ? error.message : isEditMode ? "Failed to update location." : "Failed to create location.");
    } finally {
      setSaving(false);
    }
  };

  const pageTitle = isViewMode ? "View Location" : isEditMode ? "Edit Location" : "Create New Location";

  const toggleCheckbox = (label: string, checked: boolean, onChange: (v: boolean) => void) => (
    <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-4 transition-all hover:bg-white">
      <div><p className="text-xs font-bold uppercase tracking-tighter text-slate-700">{label}</p></div>
      <input type="checkbox" disabled={isViewMode || saving} className="h-5 w-5 rounded-md border-slate-300 accent-accent-blue disabled:cursor-not-allowed" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );

  if (loading) {
    return <div className="min-h-screen bg-white p-10 font-sans"><div className="py-5"><div className="z-50 h-1 w-full overflow-hidden bg-gray-200"><div className="h-full animate-linear-loading bg-blue-100" /></div><div className="animate-pulse py-20 text-center text-sm text-slate-400">Loading location...</div></div></div>;
  }

  return (
    <form onSubmit={handleSubmit} className="min-h-screen bg-white px-10 pb-10 font-sans">
      <div className="sticky left-0 right-0 top-0 z-10 mx-auto flex items-center justify-between bg-white py-10">
        <div><h1 className="text-xl font-semibold tracking-tight text-slate-900">{pageTitle}</h1><p className="text-xs font-medium text-slate-500">Organization Management · Location</p></div>
        <div className="flex items-center gap-3"><button type="button" onClick={() => router.back()} className="flex items-center gap-2 rounded-lg px-5 py-2 text-xs font-bold uppercase text-slate-500 transition-all hover:bg-slate-50 hover:cursor-pointer"><Undo2 size={16} /> {isViewMode ? "Back" : "Discard"}</button>{!isViewMode && <button type="submit" disabled={saving} className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-70 hover:cursor-pointer"><Save size={16} /> {saving ? "Saving..." : isEditMode ? "Update now" : "Save now"}</button>}</div>
      </div>

      {errorMessage && <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">{errorMessage}</div>}

      <div className="mx-auto grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
            <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4"><div className="rounded-lg bg-blue-50 p-2 text-accent-blue"><MapPinned size={18} /></div><h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Location Profile</h3></div>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div><label className={labelClasses}>Location Code</label><input disabled={isViewMode || saving} required className={simpleInputClasses} placeholder="LOC-001" value={formData.code} onChange={(e) => set({ code: e.target.value })} /></div>
              <div><label className={labelClasses}>Location Name</label><input disabled={isViewMode || saving} required className={simpleInputClasses} placeholder="Aisle A1" value={formData.name} onChange={(e) => set({ name: e.target.value })} /></div>
              <div><label className={labelClasses}>Warehouse</label><SearchableSelect disabled={isViewMode || saving} className={simpleInputClasses} value={formData.warehouse} onChange={(e) => set({ warehouse: e.target.value })}><option value="">Select warehouse</option>{warehouseOptions.map((item) => <option key={item.value} value={item.value}>{item.label}{item.meta ? ` · ${item.meta}` : ""}</option>)}</SearchableSelect></div>
              <div><label className={labelClasses}>Location Type</label><select disabled={isViewMode || saving} className={simpleInputClasses} value={formData.type} onChange={(e) => set({ type: e.target.value })}><option value="">Select type</option>{locationTypes.map((item) => <option key={item} value={item}>{item}</option>)}</select></div>
              <div><label className={labelClasses}>Parent Location</label><SearchableSelect disabled={isViewMode || saving} className={simpleInputClasses} value={formData.parent} onChange={(e) => set({ parent: e.target.value })}><option value="">No parent</option>{parentOptions.map((item) => <option key={item.value} value={item.value}>{item.label}{item.meta ? ` · ${item.meta}` : ""}</option>)}</SearchableSelect></div>
              <div><label className={labelClasses}>Sequence No</label><input disabled={isViewMode || saving} type="number" className={simpleInputClasses} placeholder="10" value={formData.sequenceNo} onChange={(e) => set({ sequenceNo: e.target.value })} /></div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
            <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4"><div className="rounded-lg bg-blue-50 p-2 text-accent-blue"><Settings2 size={18} /></div><h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Capacity and Notes</h3></div>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div><label className={labelClasses}>Max Weight</label><input disabled={isViewMode || saving} type="number" className={simpleInputClasses} placeholder="0.00" value={formData.maxWeight} onChange={(e) => set({ maxWeight: e.target.value })} /></div>
              <div><label className={labelClasses}>Max Volume</label><input disabled={isViewMode || saving} type="number" className={simpleInputClasses} placeholder="0.00" value={formData.maxVolume} onChange={(e) => set({ maxVolume: e.target.value })} /></div>
              <div><label className={labelClasses}>Current Capacity</label><input disabled={isViewMode || saving} type="number" className={simpleInputClasses} placeholder="0.00" value={formData.currentCapacity} onChange={(e) => set({ currentCapacity: e.target.value })} /></div>
              <div />
              <div className="md:col-span-2"><label className={labelClasses}>Remarks</label><textarea disabled={isViewMode || saving} rows={5} className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500" placeholder="Operational notes for this location" value={formData.remarks} onChange={(e) => set({ remarks: e.target.value })} /></div>
            </div>
          </div>
        </div>

        <div className="space-y-6 lg:col-span-4"><div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50"><div className="mb-6 flex items-center gap-2"><Settings2 size={18} className="text-accent-blue" /><h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Movement Rules</h3></div><div className="space-y-3">{toggleCheckbox("Active", formData.active, (v) => set({ active: v }))}{toggleCheckbox("Pickable", formData.pickable, (v) => set({ pickable: v }))}{toggleCheckbox("Receivable", formData.receivable, (v) => set({ receivable: v }))}{toggleCheckbox("Dispatchable", formData.dispatchable, (v) => set({ dispatchable: v }))}</div></div><div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50"><div className="mb-6 flex items-center gap-2"><MapPinned size={18} className="text-accent-blue" /><h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Special Flags</h3></div><div className="space-y-3">{toggleCheckbox("Quarantine", formData.quarantine, (v) => set({ quarantine: v }))}{toggleCheckbox("Damage Location", formData.damageLocation, (v) => set({ damageLocation: v }))}{toggleCheckbox("Return Location", formData.returnLocation, (v) => set({ returnLocation: v }))}</div></div></div>
      </div>
    </form>
  );
}
