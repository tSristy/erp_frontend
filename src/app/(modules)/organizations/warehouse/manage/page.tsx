"use client";

import React, { Suspense, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Save, Settings2, Undo2, Warehouse } from "lucide-react";
import {
  accountOptions,
  branchRecords,
  findWarehouse,
  warehouseCategories,
  warehouseTypes,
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
  const initialRecord = useMemo(() => (id ? findWarehouse(id) : undefined), [id]);

  const [formData, setFormData] = useState(
    () =>
      initialRecord ?? {
        id: 0,
        code: "",
        name: "",
        shortName: "",
        type: "",
        warehouseCategory: "",
        displayOrder: "",
        active: true,
        defaultWarehouse: false,
        allowNegativeStock: false,
        batchManaged: false,
        serialManaged: false,
        binManaged: true,
        quarantineEnabled: false,
        contactPerson: "",
        email: "",
        phone: "",
        country: "",
        city: "",
        zipCode: "",
        address: "",
        latitude: "",
        longitude: "",
        effectiveFrom: "",
        effectiveTo: "",
        remarks: "",
        branch: "",
        inventoryAccount: "",
        cogsAccount: "",
        salesRevenueAccount: "",
        salesReturnAccount: "",
        wipAccount: "",
      },
  );

  const titlePrefix = mode === "edit" ? "Edit" : mode === "view" ? "View" : "Create New";

  const saveRecord = () => {
    if (isView) {
      return;
    }
    console.log("Submitting Warehouse to backend:", formData);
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
              {titlePrefix} Warehouse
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
                <Warehouse size={18} />
              </div>
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                Warehouse Profile
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <label className={labelClasses}>Warehouse Code</label>
                <input disabled={isView} className={simpleInputClasses} placeholder="WH-001" value={formData.code} onChange={(event) => setFormData({ ...formData, code: event.target.value })} />
              </div>
              <div>
                <label className={labelClasses}>Branch</label>
                <select disabled={isView} className={simpleInputClasses} value={formData.branch} onChange={(event) => setFormData({ ...formData, branch: event.target.value })}>
                  <option value="">Select branch</option>
                  {branchRecords.map((item) => (
                    <option key={item.id} value={item.name}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClasses}>Warehouse Name</label>
                <input disabled={isView} className={simpleInputClasses} placeholder="Central Warehouse" value={formData.name} onChange={(event) => setFormData({ ...formData, name: event.target.value })} />
              </div>
              <div>
                <label className={labelClasses}>Short Name</label>
                <input disabled={isView} className={simpleInputClasses} placeholder="CWH" value={formData.shortName} onChange={(event) => setFormData({ ...formData, shortName: event.target.value })} />
              </div>
              <div>
                <label className={labelClasses}>Warehouse Type</label>
                <select disabled={isView} className={simpleInputClasses} value={formData.type} onChange={(event) => setFormData({ ...formData, type: event.target.value })}>
                  <option value="">Select type</option>
                  {warehouseTypes.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClasses}>Warehouse Category</label>
                <select disabled={isView} className={simpleInputClasses} value={formData.warehouseCategory} onChange={(event) => setFormData({ ...formData, warehouseCategory: event.target.value })}>
                  <option value="">Select category</option>
                  {warehouseCategories.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClasses}>Display Order</label>
                <input disabled={isView} type="number" className={simpleInputClasses} placeholder="1" value={formData.displayOrder} onChange={(event) => setFormData({ ...formData, displayOrder: event.target.value })} />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
            <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
              <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
                <Settings2 size={18} />
              </div>
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                Contact and Address
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <label className={labelClasses}>Contact Person</label>
                <input disabled={isView} className={simpleInputClasses} placeholder="Warehouse Manager" value={formData.contactPerson} onChange={(event) => setFormData({ ...formData, contactPerson: event.target.value })} />
              </div>
              <div>
                <label className={labelClasses}>Email</label>
                <input disabled={isView} type="email" className={simpleInputClasses} placeholder="warehouse@company.com" value={formData.email} onChange={(event) => setFormData({ ...formData, email: event.target.value })} />
              </div>
              <div>
                <label className={labelClasses}>Phone</label>
                <input disabled={isView} type="tel" className={simpleInputClasses} placeholder="+880 2 000000" value={formData.phone} onChange={(event) => setFormData({ ...formData, phone: event.target.value })} />
              </div>
              <div>
                <label className={labelClasses}>Country</label>
                <input disabled={isView} className={simpleInputClasses} placeholder="Bangladesh" value={formData.country} onChange={(event) => setFormData({ ...formData, country: event.target.value })} />
              </div>
              <div>
                <label className={labelClasses}>City</label>
                <input disabled={isView} className={simpleInputClasses} placeholder="Dhaka" value={formData.city} onChange={(event) => setFormData({ ...formData, city: event.target.value })} />
              </div>
              <div>
                <label className={labelClasses}>Zip Code</label>
                <input disabled={isView} className={simpleInputClasses} placeholder="1207" value={formData.zipCode} onChange={(event) => setFormData({ ...formData, zipCode: event.target.value })} />
              </div>
              <div>
                <label className={labelClasses}>Latitude</label>
                <input disabled={isView} type="number" className={simpleInputClasses} placeholder="23.8103" value={formData.latitude} onChange={(event) => setFormData({ ...formData, latitude: event.target.value })} />
              </div>
              <div>
                <label className={labelClasses}>Longitude</label>
                <input disabled={isView} type="number" className={simpleInputClasses} placeholder="90.4125" value={formData.longitude} onChange={(event) => setFormData({ ...formData, longitude: event.target.value })} />
              </div>
              <div className="md:col-span-2">
                <label className={labelClasses}>Address</label>
                <textarea disabled={isView} rows={4} className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:bg-slate-50 disabled:text-slate-500" placeholder="Warehouse address" value={formData.address} onChange={(event) => setFormData({ ...formData, address: event.target.value })} />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
            <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
              <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
                <Settings2 size={18} />
              </div>
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                Dates and Accounting
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <label className={labelClasses}>Effective From</label>
                <input disabled={isView} type="date" className={simpleInputClasses} value={formData.effectiveFrom} onChange={(event) => setFormData({ ...formData, effectiveFrom: event.target.value })} />
              </div>
              <div>
                <label className={labelClasses}>Effective To</label>
                <input disabled={isView} type="date" className={simpleInputClasses} value={formData.effectiveTo} onChange={(event) => setFormData({ ...formData, effectiveTo: event.target.value })} />
              </div>
              <div>
                <label className={labelClasses}>Inventory Account</label>
                <select disabled={isView} className={simpleInputClasses} value={formData.inventoryAccount} onChange={(event) => setFormData({ ...formData, inventoryAccount: event.target.value })}>
                  <option value="">Select inventory account</option>
                  {accountOptions.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClasses}>COGS Account</label>
                <select disabled={isView} className={simpleInputClasses} value={formData.cogsAccount} onChange={(event) => setFormData({ ...formData, cogsAccount: event.target.value })}>
                  <option value="">Select COGS account</option>
                  {accountOptions.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClasses}>Sales Revenue Account</label>
                <select disabled={isView} className={simpleInputClasses} value={formData.salesRevenueAccount} onChange={(event) => setFormData({ ...formData, salesRevenueAccount: event.target.value })}>
                  <option value="">Select revenue account</option>
                  {accountOptions.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClasses}>Sales Return Account</label>
                <select disabled={isView} className={simpleInputClasses} value={formData.salesReturnAccount} onChange={(event) => setFormData({ ...formData, salesReturnAccount: event.target.value })}>
                  <option value="">Select sales return account</option>
                  {accountOptions.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClasses}>WIP Account</label>
                <select disabled={isView} className={simpleInputClasses} value={formData.wipAccount} onChange={(event) => setFormData({ ...formData, wipAccount: event.target.value })}>
                  <option value="">Select WIP account</option>
                  {accountOptions.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>
              <div />
              <div className="md:col-span-2">
                <label className={labelClasses}>Remarks</label>
                <textarea disabled={isView} rows={4} className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:bg-slate-50 disabled:text-slate-500" placeholder="Additional warehouse notes" value={formData.remarks} onChange={(event) => setFormData({ ...formData, remarks: event.target.value })} />
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
            <div className="mb-6 flex items-center gap-2">
              <Settings2 size={18} className="text-accent-blue" />
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                Warehouse Controls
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
                  <p className="text-xs font-bold uppercase tracking-tighter text-slate-700">Default Warehouse</p>
                </div>
                <input disabled={isView} type="checkbox" className="h-5 w-5 rounded-md border-slate-300 accent-accent-blue" checked={formData.defaultWarehouse} onChange={(event) => setFormData({ ...formData, defaultWarehouse: event.target.checked })} />
              </label>
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-4 transition-all hover:bg-white">
                <div>
                  <p className="text-xs font-bold uppercase tracking-tighter text-slate-700">Allow Negative Stock</p>
                </div>
                <input disabled={isView} type="checkbox" className="h-5 w-5 rounded-md border-slate-300 accent-accent-blue" checked={formData.allowNegativeStock} onChange={(event) => setFormData({ ...formData, allowNegativeStock: event.target.checked })} />
              </label>
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-4 transition-all hover:bg-white">
                <div>
                  <p className="text-xs font-bold uppercase tracking-tighter text-slate-700">Quarantine Enabled</p>
                </div>
                <input disabled={isView} type="checkbox" className="h-5 w-5 rounded-md border-slate-300 accent-accent-blue" checked={formData.quarantineEnabled} onChange={(event) => setFormData({ ...formData, quarantineEnabled: event.target.checked })} />
              </label>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
            <div className="mb-6 flex items-center gap-2">
              <Warehouse size={18} className="text-accent-blue" />
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                Inventory Handling
              </h3>
            </div>

            <div className="space-y-3">
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-4 transition-all hover:bg-white">
                <div>
                  <p className="text-xs font-bold uppercase tracking-tighter text-slate-700">Batch Managed</p>
                </div>
                <input disabled={isView} type="checkbox" className="h-5 w-5 rounded-md border-slate-300 accent-accent-blue" checked={formData.batchManaged} onChange={(event) => setFormData({ ...formData, batchManaged: event.target.checked })} />
              </label>
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-4 transition-all hover:bg-white">
                <div>
                  <p className="text-xs font-bold uppercase tracking-tighter text-slate-700">Serial Managed</p>
                </div>
                <input disabled={isView} type="checkbox" className="h-5 w-5 rounded-md border-slate-300 accent-accent-blue" checked={formData.serialManaged} onChange={(event) => setFormData({ ...formData, serialManaged: event.target.checked })} />
              </label>
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-4 transition-all hover:bg-white">
                <div>
                  <p className="text-xs font-bold uppercase tracking-tighter text-slate-700">Bin Managed</p>
                </div>
                <input disabled={isView} type="checkbox" className="h-5 w-5 rounded-md border-slate-300 accent-accent-blue" checked={formData.binManaged} onChange={(event) => setFormData({ ...formData, binManaged: event.target.checked })} />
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
