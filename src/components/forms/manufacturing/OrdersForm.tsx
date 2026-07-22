"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Save, Undo2, Factory } from "lucide-react";
import { 
  emptyManufacturingFormData, 
  findManufacturingFormData, 
  productionSelectOptions,
  fetchFinishedGoods,
  fetchBomsDropdown,
  fetchWarehouses
} from "@/services/production/production-service";
import type { ManufacturingOrderFormData } from "@/services/production/production-service";

type ManageMode = "create" | "edit" | "view";

export default function ManufacturingManagePage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const mode = (searchParams.get("mode") ?? "create") as ManageMode;
  const id = searchParams.get("id");

  const isViewMode = mode === "view";
  const [formData, setFormData] = useState<ManufacturingOrderFormData>(emptyManufacturingFormData());

  const [fgOptions, setFgOptions] = useState<{value: string, label: string}[]>([]);
  const [bomOptions, setBomOptions] = useState<{value: string, label: string}[]>([]);
  const [whOptions, setWhOptions] = useState<{value: string, label: string}[]>([]);

  useEffect(() => {
    fetchFinishedGoods().then(setFgOptions);
    fetchBomsDropdown().then(setBomOptions);
    fetchWarehouses().then(setWhOptions);

    if (mode === "create") {
      setFormData(emptyManufacturingFormData());
      return;
    }
    setFormData(findManufacturingFormData(id));
  }, [id, mode]);

  const pageTitle = useMemo(() => {
    if (isViewMode) return "View Production Order";
    if (mode === "edit") return "Edit Production Order";
    return "Create Kitchen Production Order";
  }, [mode, isViewMode]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isViewMode) return router.back();
    console.log("Saving Manufacturing Order:", formData);
    router.push("/manufacturing/orders");
  };

  const updateForm = (key: keyof ManufacturingOrderFormData, value: any) => {
    setFormData(prev => ({ ...prev, [key]: value }));
  };

  return (
    <form onSubmit={handleSubmit} className="min-h-screen bg-slate-50 px-10 pb-36 font-sans">
      <div className="sticky left-0 right-0 top-0 z-10 mx-auto flex items-center justify-between bg-slate-50 py-10">
        <div className="flex items-center gap-3">
          <div className="bg-indigo-600 p-2 rounded-lg text-white">
            <Factory size={24} />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">{pageTitle}</h1>
            <p className="text-xs font-medium text-slate-500">Produce FG and SFG</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => router.back()} className="flex items-center gap-2 rounded-lg px-5 py-2 text-xs font-bold uppercase text-slate-500 hover:bg-slate-200 transition-colors">
            <Undo2 size={16} /> Back
          </button>
          {!isViewMode && (
            <button type="submit" className="flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2 text-xs font-bold uppercase text-white hover:bg-indigo-700 transition-colors">
              <Save size={16} /> Save Order
            </button>
          )}
        </div>
      </div>

      <div className="mx-auto max-w-4xl space-y-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <h3 className="mb-6 text-sm font-bold uppercase tracking-tight text-indigo-900">Production Details</h3>
          <div className="grid grid-cols-2 gap-6">
            <Field label="Order No" value={formData.orderNo} disabled={isViewMode} onChange={(v: any) => updateForm("orderNo", v)} />
            <Field label="Order Date" type="date" value={formData.orderDate} disabled={isViewMode} onChange={(v: any) => updateForm("orderDate", v)} />
            <SelectField label="Finished Good / SFG" value={formData.finishedGoodId} options={fgOptions} disabled={isViewMode} onChange={(v: any) => updateForm("finishedGoodId", v)} />
            <SelectField label="Recipe (BOM)" value={formData.bomId} options={bomOptions} disabled={isViewMode} onChange={(v: any) => updateForm("bomId", v)} />
            <SelectField label="Production Kitchen" value={formData.productionWarehouseId} options={whOptions} disabled={isViewMode} onChange={(v: any) => updateForm("productionWarehouseId", v)} />
            <SelectField label="Status" value={formData.status} options={productionSelectOptions.status} disabled={isViewMode} onChange={(v: any) => updateForm("status", v)} />
            <Field label="Planned Quantity" type="number" value={formData.plannedQuantity} disabled={isViewMode} onChange={(v: any) => updateForm("plannedQuantity", v)} />
            <Field label="Actual Produced Quantity" type="number" value={formData.producedQuantity} disabled={isViewMode} onChange={(v: any) => updateForm("producedQuantity", v)} />
          </div>
        </div>

        {formData.status === "COMPLETED" && (
           <div className="rounded-2xl border border-green-200 bg-green-50 p-6 shadow-sm flex items-start gap-4">
              <div className="text-green-600 font-bold mt-1">✔</div>
              <div>
                 <h4 className="text-sm font-bold text-green-900">Production Completed</h4>
                 <p className="text-xs text-green-800 mt-1">
                   Raw materials have been automatically deducted from inventory, and {formData.producedQuantity} units of {fgOptions.find(f => f.value === formData.finishedGoodId)?.label || "the product"} have been added to {whOptions.find(w => w.value === formData.productionWarehouseId)?.label}.
                 </p>
              </div>
           </div>
        )}
      </div>
    </form>
  );
}

function Field({ label, value, disabled, onChange, type = "text" }: any) {
  return (
    <div>
      <label className="block mb-1 text-[11px] font-bold uppercase text-slate-500">{label}</label>
      <input type={type} disabled={disabled} value={value || ""} onChange={(e) => onChange(type === "number" ? Number(e.target.value) : e.target.value)} className="w-full rounded-xl border border-slate-200 px-4 py-2 text-sm disabled:bg-slate-50 focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 outline-none" />
    </div>
  );
}

function SelectField({ label, value, options, disabled, onChange }: any) {
  return (
    <div>
      <label className="block mb-1 text-[11px] font-bold uppercase text-slate-500">{label}</label>
      <select disabled={disabled} value={value || ""} onChange={(e) => onChange(e.target.value)} className="w-full rounded-xl border border-slate-200 px-4 py-2 text-sm disabled:bg-slate-50 focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 outline-none">
        <option value="">Select...</option>
        {options.map((o: any) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );
}
