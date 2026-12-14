"use client";
import SearchableSelect from "@/components/ui/SearchableSelect";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Save, Settings2, Undo2, Warehouse } from "lucide-react";
import type { InventorySelectOption } from "@/types/inventory/inventory";
import { fetchBranchOptions } from "@/services/organizations/branch-service";
import { fetchAccounts } from "@/services/finance/account-service";
import { buildWarehousePayload, createWarehouse, emptyWarehouseFormData, getWarehouseById, updateWarehouse, warehouseCategories, warehouseTypes } from "@/services/organizations/warehouse-service";
import type { WarehouseFormData } from "@/types/organizations/warehouse";

type ManageMode = "create" | "edit" | "view";
type WarehouseFormProps = { mode?: ManageMode; id?: string | null; };

const simpleInputClasses =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";
const labelClasses =
  "mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500";

export default function WarehouseForm({ mode = "create", id = null }: WarehouseFormProps) {
  const router = useRouter();
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";
  const [formData, setFormData] = useState<WarehouseFormData>(emptyWarehouseFormData);
  const [branchOptions, setBranchOptions] = useState<InventorySelectOption[]>([]);
  const [accountOptions, setAccountOptions] = useState<InventorySelectOption[]>([]);
  const [loading, setLoading] = useState(isEditMode || isViewMode);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadSelectOptions() {
      try {
        const [branches, accountsResult] = await Promise.allSettled([
          fetchBranchOptions(),
          fetchAccounts({ page: 1, limit: 500 }),
        ]);

        if (cancelled) return;

        if (branches.status === "fulfilled") {
          setBranchOptions(branches.value);
        }

        if (accountsResult.status === "fulfilled") {
          const list = Array.isArray(accountsResult.value.data) ? accountsResult.value.data : [];
          const options: InventorySelectOption[] = list.map((acc: any) => ({
            value: String(acc.id),
            label: acc.name ? (acc.code ? `${acc.name} (${acc.code})` : acc.name) : String(acc.id),
            meta: acc.code,
          }));
          setAccountOptions(options);
        }
      } catch (error) {
        console.error("Failed to fetch select options:", error);
      }
    }

    loadSelectOptions();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadWarehouse() {
      if (!id || (!isEditMode && !isViewMode)) {
        setFormData(emptyWarehouseFormData);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setErrorMessage("");
        const record = await getWarehouseById(id);
        if (!cancelled) setFormData(record);
      } catch (error) {
        console.error("Failed to load warehouse:", error);
        if (!cancelled) {
          setErrorMessage(error instanceof Error ? error.message : "Failed to load warehouse.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadWarehouse();

    return () => {
      cancelled = true;
    };
  }, [id, isEditMode, isViewMode]);

  const set = (field: Partial<WarehouseFormData>) => setFormData((prev) => ({ ...prev, ...field }));

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (isViewMode) {
      router.back();
      return;
    }

    try {
      setSaving(true);
      setErrorMessage("");
      const payload = buildWarehousePayload(formData);

      if (isEditMode && id) {
        await updateWarehouse(id, payload);
      } else {
        await createWarehouse(payload);
      }

      router.push("/organizations/warehouse");
      router.refresh();
    } catch (error) {
      console.error(isEditMode ? "Failed to update warehouse:" : "Failed to create warehouse:", error);
      setErrorMessage(error instanceof Error ? error.message : isEditMode ? "Failed to update warehouse." : "Failed to create warehouse.");
    } finally {
      setSaving(false);
    }
  };

  const pageTitle = isViewMode ? "View Warehouse" : isEditMode ? "Edit Warehouse" : "Create New Warehouse";

  const toggleRow = (label: string, checked: boolean, onChange: (v: boolean) => void) => (
    <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-4 transition-all hover:bg-white">
      <div><p className="text-xs font-bold uppercase tracking-tighter text-slate-700">{label}</p></div>
      <input
        type="checkbox"
        disabled={isViewMode || saving}
        className="h-5 w-5 rounded-md border-slate-300 accent-accent-blue disabled:cursor-not-allowed"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
    </label>
  );

  const accountSelect = (label: string, value: string, placeholder: string, onChange: (v: string) => void) => {
    const isCustomOrUnknown = Boolean(
      value && !accountOptions.some((opt) => String(opt.value) === String(value) || opt.label === value)
    );

    return (
      <div>
        <label className={labelClasses}>{label}</label>
        <SearchableSelect
          disabled={isViewMode || saving}
          className={simpleInputClasses}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        >
          <option value="">{placeholder}</option>
          {isCustomOrUnknown && <option value={value}>{value}</option>}
          {accountOptions.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </SearchableSelect>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white p-10 font-sans">
        <div className="py-5">
          <div className="z-50 h-1 w-full overflow-hidden bg-gray-200">
            <div className="h-full animate-linear-loading bg-blue-100" />
          </div>
          <div className="animate-pulse py-20 text-center text-sm text-slate-400">
            Loading warehouse...
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="min-h-screen bg-white px-10 pb-10 font-sans">
      <div className="sticky left-0 right-0 top-0 z-10 mx-auto flex items-center justify-between bg-white py-10">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">{pageTitle}</h1>
          <p className="text-xs font-medium text-slate-500">Organization Management · Warehouse</p>
        </div>
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => router.back()} className="flex items-center gap-2 rounded-lg px-5 py-2 text-xs font-bold uppercase text-slate-500 transition-all hover:bg-slate-50 hover:cursor-pointer">
            <Undo2 size={16} /> {isViewMode ? "Back" : "Discard"}
          </button>
          {!isViewMode && (
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-70 hover:cursor-pointer"
            >
              <Save size={16} /> {saving ? "Saving..." : isEditMode ? "Update now" : "Save now"}
            </button>
          )}
        </div>
      </div>

      {errorMessage && (
        <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
          {errorMessage}
        </div>
      )}

      <div className="mx-auto grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
            <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
              <div className="rounded-lg bg-blue-50 p-2 text-accent-blue"><Warehouse size={18} /></div>
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Warehouse Profile</h3>
            </div>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div><label className={labelClasses}>Warehouse Code</label><input disabled={isViewMode || saving} className={simpleInputClasses} placeholder="WH-001" value={formData.code} onChange={(e) => set({ code: e.target.value })} /></div>
              <div>
                <label className={labelClasses}>Branch</label>
                <SearchableSelect disabled={isViewMode || saving} className={simpleInputClasses} value={formData.branch} onChange={(e) => set({ branch: e.target.value })}>
                  <option value="">Select branch</option>
                  {branchOptions.map((item) => <option key={item.value} value={item.value}>{item.label}{item.meta ? ` · ${item.meta}` : ""}</option>)}
                </SearchableSelect>
              </div>
              <div><label className={labelClasses}>Warehouse Name</label><input disabled={isViewMode || saving} className={simpleInputClasses} placeholder="Central Warehouse" value={formData.name} onChange={(e) => set({ name: e.target.value })} /></div>
              <div><label className={labelClasses}>Short Name</label><input disabled={isViewMode || saving} className={simpleInputClasses} placeholder="CWH" value={formData.shortName} onChange={(e) => set({ shortName: e.target.value })} /></div>
              <div>
                <label className={labelClasses}>Warehouse Type</label>
                <select disabled={isViewMode || saving} className={simpleInputClasses} value={formData.type} onChange={(e) => set({ type: e.target.value })}>
                  <option value="">Select type</option>
                  {warehouseTypes.map((item) => <option key={item} value={item}>{item}</option>)}
                </select>
              </div>
              <div>
                <label className={labelClasses}>Warehouse Category</label>
                <select disabled={isViewMode || saving} className={simpleInputClasses} value={formData.warehouseCategory} onChange={(e) => set({ warehouseCategory: e.target.value })}>
                  <option value="">Select category</option>
                  {warehouseCategories.map((item) => <option key={item} value={item}>{item}</option>)}
                </select>
              </div>
              <div><label className={labelClasses}>Display Order</label><input disabled={isViewMode || saving} type="number" className={simpleInputClasses} placeholder="1" value={formData.displayOrder} onChange={(e) => set({ displayOrder: e.target.value })} /></div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
            <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
              <div className="rounded-lg bg-blue-50 p-2 text-accent-blue"><Settings2 size={18} /></div>
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Contact and Address</h3>
            </div>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div><label className={labelClasses}>Contact Person</label><input disabled={isViewMode || saving} className={simpleInputClasses} placeholder="Warehouse Manager" value={formData.contactPerson} onChange={(e) => set({ contactPerson: e.target.value })} /></div>
              <div><label className={labelClasses}>Email</label><input disabled={isViewMode || saving} type="email" className={simpleInputClasses} placeholder="warehouse@company.com" value={formData.email} onChange={(e) => set({ email: e.target.value })} /></div>
              <div><label className={labelClasses}>Phone</label><input disabled={isViewMode || saving} type="tel" className={simpleInputClasses} placeholder="+880 2 000000" value={formData.phone} onChange={(e) => set({ phone: e.target.value })} /></div>
              <div><label className={labelClasses}>VAT / BIN Number</label><input disabled={isViewMode || saving} className={simpleInputClasses} placeholder="001234567-0101" value={formData.vatNumber} onChange={(e) => set({ vatNumber: e.target.value })} /></div>
              <div><label className={labelClasses}>Country</label><input disabled={isViewMode || saving} className={simpleInputClasses} placeholder="Bangladesh" value={formData.country} onChange={(e) => set({ country: e.target.value })} /></div>
              <div><label className={labelClasses}>City</label><input disabled={isViewMode || saving} className={simpleInputClasses} placeholder="Dhaka" value={formData.city} onChange={(e) => set({ city: e.target.value })} /></div>
              <div><label className={labelClasses}>Zip Code</label><input disabled={isViewMode || saving} className={simpleInputClasses} placeholder="1207" value={formData.zipCode} onChange={(e) => set({ zipCode: e.target.value })} /></div>
              <div><label className={labelClasses}>Latitude</label><input disabled={isViewMode || saving} type="number" className={simpleInputClasses} placeholder="23.8103" value={formData.latitude} onChange={(e) => set({ latitude: e.target.value })} /></div>
              <div><label className={labelClasses}>Longitude</label><input disabled={isViewMode || saving} type="number" className={simpleInputClasses} placeholder="90.4125" value={formData.longitude} onChange={(e) => set({ longitude: e.target.value })} /></div>
              <div className="md:col-span-2">
                <label className={labelClasses}>Address</label>
                <textarea disabled={isViewMode || saving} rows={4} className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500" placeholder="Warehouse address" value={formData.address} onChange={(e) => set({ address: e.target.value })} />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
            <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
              <div className="rounded-lg bg-blue-50 p-2 text-accent-blue"><Settings2 size={18} /></div>
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Dates and Accounting</h3>
            </div>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div><label className={labelClasses}>Effective From</label><input disabled={isViewMode || saving} type="date" className={simpleInputClasses} value={formData.effectiveFrom} onChange={(e) => set({ effectiveFrom: e.target.value })} /></div>
              <div><label className={labelClasses}>Effective To</label><input disabled={isViewMode || saving} type="date" className={simpleInputClasses} value={formData.effectiveTo} onChange={(e) => set({ effectiveTo: e.target.value })} /></div>
              {accountSelect("Inventory Account", formData.inventoryAccount, "Select inventory account", (v) => set({ inventoryAccount: v }))}
              {accountSelect("COGS Account", formData.cogsAccount, "Select COGS account", (v) => set({ cogsAccount: v }))}
              {accountSelect("Sales Revenue Account", formData.salesRevenueAccount, "Select revenue account", (v) => set({ salesRevenueAccount: v }))}
              {accountSelect("Sales Return Account", formData.salesReturnAccount, "Select sales return account", (v) => set({ salesReturnAccount: v }))}
              {accountSelect("WIP Account", formData.wipAccount, "Select WIP account", (v) => set({ wipAccount: v }))}
              {accountSelect("VAT Payable Account", formData.vatPayableAccount, "Select VAT payable account", (v) => set({ vatPayableAccount: v }))}
              <div className="md:col-span-2">
                <label className={labelClasses}>Remarks</label>
                <textarea disabled={isViewMode || saving} rows={4} className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500" placeholder="Additional warehouse notes" value={formData.remarks} onChange={(e) => set({ remarks: e.target.value })} />
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
            <div className="mb-6 flex items-center gap-2">
              <Settings2 size={18} className="text-accent-blue" />
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Warehouse Controls</h3>
            </div>
            <div className="space-y-3">
              {toggleRow("Active", formData.active, (v) => set({ active: v }))}
              {toggleRow("Default Warehouse", formData.defaultWarehouse, (v) => set({ defaultWarehouse: v }))}
              {toggleRow("Allow Negative Stock", formData.allowNegativeStock, (v) => set({ allowNegativeStock: v }))}
              {toggleRow("Quarantine Enabled", formData.quarantineEnabled, (v) => set({ quarantineEnabled: v }))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
            <div className="mb-6 flex items-center gap-2">
              <Warehouse size={18} className="text-accent-blue" />
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Inventory Handling</h3>
            </div>
            <div className="space-y-3">
              {toggleRow("Batch Managed", formData.batchManaged, (v) => set({ batchManaged: v }))}
              {toggleRow("Serial Managed", formData.serialManaged, (v) => set({ serialManaged: v }))}
              {toggleRow("Bin Managed", formData.binManaged, (v) => set({ binManaged: v }))}
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}
