"use client";

import React, { Suspense, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { MapPinned, Save, Settings2, Undo2 } from "lucide-react";
import {
  findLocation,
  locationRecords,
  locationTypes,
} from "@/services/organizations/organization-service";

const simpleInputClasses =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:bg-slate-50 disabled:text-slate-500";
const labelClasses =
  "mb-1.5 ml-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500";

function ManageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const mode = searchParams.get("mode") ?? "create";
  const id = searchParams.get("id");
  const isView = mode === "view";
  const initialRecord = useMemo(() => (id ? findLocation(id) : undefined), [id]);

  const [formData, setFormData] = useState(
    () =>
      initialRecord ?? {
        id: 0,
        code: "",
        name: "",
        type: "",
        active: true,
        pickable: true,
        receivable: true,
        dispatchable: true,
        quarantine: false,
        damageLocation: false,
        returnLocation: false,
        sequenceNo: "",
        maxWeight: "",
        maxVolume: "",
        currentCapacity: "",
        remarks: "",
        parent: "",
      },
  );

  const titlePrefix = mode === "edit" ? "Edit" : mode === "view" ? "View" : "Create New";

  const saveRecord = () => {
    if (isView) {
      return;
    }
    console.log("Submitting Location to backend:", formData);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    saveRecord();
  };

  return (
    <div className="min-h-screen bg-white px-10 pb-10 font-sans">
      <div className="sticky left-0 right-0 top-0 z-10 mx-auto flex items-center justify-between bg-white py-10">
        <div className="flex items-center gap-4">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">
              {titlePrefix} Location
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
            <Undo2 size={16} /> Discard
          </button>
          {!isView && (
            <button
              type="button"
              onClick={saveRecord}
              className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700"
            >
              <Save size={16} /> Save now
            </button>
          )}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mx-auto grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
            <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
              <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
                <MapPinned size={18} />
              </div>
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                Location Profile
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <label className={labelClasses}>Location Code</label>
                <input disabled={isView} className={simpleInputClasses} placeholder="LOC-001" value={formData.code} onChange={(event) => setFormData({ ...formData, code: event.target.value })} />
              </div>
              <div>
                <label className={labelClasses}>Location Name</label>
                <input disabled={isView} className={simpleInputClasses} placeholder="Aisle A1" value={formData.name} onChange={(event) => setFormData({ ...formData, name: event.target.value })} />
              </div>
              <div>
                <label className={labelClasses}>Location Type</label>
                <select disabled={isView} className={simpleInputClasses} value={formData.type} onChange={(event) => setFormData({ ...formData, type: event.target.value })}>
                  <option value="">Select type</option>
                  {locationTypes.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClasses}>Parent Location</label>
                <select disabled={isView} className={simpleInputClasses} value={formData.parent} onChange={(event) => setFormData({ ...formData, parent: event.target.value })}>
                  <option value="">No parent</option>
                  {locationRecords.map((item) => (
                    <option key={item.id} value={item.name}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClasses}>Sequence No</label>
                <input disabled={isView} type="number" className={simpleInputClasses} placeholder="10" value={formData.sequenceNo} onChange={(event) => setFormData({ ...formData, sequenceNo: event.target.value })} />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
            <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
              <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
                <Settings2 size={18} />
              </div>
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                Capacity and Notes
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <label className={labelClasses}>Max Weight</label>
                <input disabled={isView} type="number" className={simpleInputClasses} placeholder="0.00" value={formData.maxWeight} onChange={(event) => setFormData({ ...formData, maxWeight: event.target.value })} />
              </div>
              <div>
                <label className={labelClasses}>Max Volume</label>
                <input disabled={isView} type="number" className={simpleInputClasses} placeholder="0.00" value={formData.maxVolume} onChange={(event) => setFormData({ ...formData, maxVolume: event.target.value })} />
              </div>
              <div>
                <label className={labelClasses}>Current Capacity</label>
                <input disabled={isView} type="number" className={simpleInputClasses} placeholder="0.00" value={formData.currentCapacity} onChange={(event) => setFormData({ ...formData, currentCapacity: event.target.value })} />
              </div>
              <div />
              <div className="md:col-span-2">
                <label className={labelClasses}>Remarks</label>
                <textarea disabled={isView} rows={5} className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:bg-slate-50 disabled:text-slate-500" placeholder="Operational notes for this location" value={formData.remarks} onChange={(event) => setFormData({ ...formData, remarks: event.target.value })} />
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
            <div className="mb-6 flex items-center gap-2">
              <Settings2 size={18} className="text-accent-blue" />
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                Movement Rules
              </h3>
            </div>

            <div className="space-y-3">
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-4 transition-all hover:bg-white">
                <div>
                  <p className="text-xs font-bold uppercase tracking-tighter text-slate-700">Active</p>
                </div>
                <input disabled={isView} type="checkbox" className="h-5 w-5 rounded-md border-slate-300 accent-accent-blue" checked={formData.active} onChange={(event) => setFormData({ ...formData, active: event.target.checked })} />
              </label>
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-4 transition-all hover:bg-white">
                <div>
                  <p className="text-xs font-bold uppercase tracking-tighter text-slate-700">Pickable</p>
                </div>
                <input disabled={isView} type="checkbox" className="h-5 w-5 rounded-md border-slate-300 accent-accent-blue" checked={formData.pickable} onChange={(event) => setFormData({ ...formData, pickable: event.target.checked })} />
              </label>
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-4 transition-all hover:bg-white">
                <div>
                  <p className="text-xs font-bold uppercase tracking-tighter text-slate-700">Receivable</p>
                </div>
                <input disabled={isView} type="checkbox" className="h-5 w-5 rounded-md border-slate-300 accent-accent-blue" checked={formData.receivable} onChange={(event) => setFormData({ ...formData, receivable: event.target.checked })} />
              </label>
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-4 transition-all hover:bg-white">
                <div>
                  <p className="text-xs font-bold uppercase tracking-tighter text-slate-700">Dispatchable</p>
                </div>
                <input disabled={isView} type="checkbox" className="h-5 w-5 rounded-md border-slate-300 accent-accent-blue" checked={formData.dispatchable} onChange={(event) => setFormData({ ...formData, dispatchable: event.target.checked })} />
              </label>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
            <div className="mb-6 flex items-center gap-2">
              <MapPinned size={18} className="text-accent-blue" />
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                Special Flags
              </h3>
            </div>

            <div className="space-y-3">
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-4 transition-all hover:bg-white">
                <div>
                  <p className="text-xs font-bold uppercase tracking-tighter text-slate-700">Quarantine</p>
                </div>
                <input disabled={isView} type="checkbox" className="h-5 w-5 rounded-md border-slate-300 accent-accent-blue" checked={formData.quarantine} onChange={(event) => setFormData({ ...formData, quarantine: event.target.checked })} />
              </label>
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-4 transition-all hover:bg-white">
                <div>
                  <p className="text-xs font-bold uppercase tracking-tighter text-slate-700">Damage Location</p>
                </div>
                <input disabled={isView} type="checkbox" className="h-5 w-5 rounded-md border-slate-300 accent-accent-blue" checked={formData.damageLocation} onChange={(event) => setFormData({ ...formData, damageLocation: event.target.checked })} />
              </label>
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-4 transition-all hover:bg-white">
                <div>
                  <p className="text-xs font-bold uppercase tracking-tighter text-slate-700">Return Location</p>
                </div>
                <input disabled={isView} type="checkbox" className="h-5 w-5 rounded-md border-slate-300 accent-accent-blue" checked={formData.returnLocation} onChange={(event) => setFormData({ ...formData, returnLocation: event.target.checked })} />
              </label>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}

export default function ManagePage() {
  return (
    <Suspense fallback={<div className="p-10 text-sm text-slate-400">Loading form...</div>}>
      <ManageContent />
    </Suspense>
  );
}
