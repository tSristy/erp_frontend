"use client";
import SearchableSelect from "@/components/ui/SearchableSelect";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Plus, Save, Trash2, Undo2, AlertCircle } from "lucide-react";
import type { RestaurantOrderFormData, RestaurantOrderDetailFormData, RestaurantPaymentFormData, RestaurantFieldConfig } from "@/types/restaurant-pos/restaurant";
import { emptyRestaurantFormData, findRestaurantFormData, createRestaurantDetail, createRestaurantPayment, restaurantSelectOptions, validateReturnQuantity } from "@/services/restaurant-pos/restaurant-service";

type ManageMode = "create" | "edit" | "view";

const statusOptions = [
  { value: "NEW", label: "New Refund" },
  { value: "PAID", label: "Refund Settled" },
  { value: "CANCELLED", label: "Voided" },
];

const headerFields: RestaurantFieldConfig[] = [
  { key: "orderNo", label: "Refund No", type: "text" },
  { key: "orderDate", label: "Refund Date", type: "date" },
  { key: "referenceOrderId", label: "Reference Order", type: "select", options: restaurantSelectOptions.referenceOrders },
  { key: "customer", label: "Customer", type: "select", options: restaurantSelectOptions.customers },
  { key: "warehouse", label: "Return Kitchen/Warehouse", type: "select", options: restaurantSelectOptions.warehouses },
  { key: "status", label: "Status", type: "select", options: statusOptions },
];

const lineFields: RestaurantFieldConfig[] = [
  { key: "product", label: "Menu Item", type: "select", options: restaurantSelectOptions.products },
  { key: "quantity", label: "Refund Qty", type: "number" },
  { key: "unitPrice", label: "Unit Price", type: "number" },
  { key: "lineTotal", label: "Refund Line Total", type: "number" },
];

const paymentFields: RestaurantFieldConfig[] = [
  { key: "paymentMode", label: "Refund Mode", type: "select", options: restaurantSelectOptions.paymentModes },
  { key: "amount", label: "Refund Amount", type: "number" },
  { key: "referenceNumber", label: "Ref Number (Card/MFS)", type: "text" },
];

export interface ReturnsFormProps {
  mode?: ManageMode;
  id?: string | number | null;
}

function ReturnsFormContent({ mode: propMode, id: propId }: ReturnsFormProps = {}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const mode = (propMode ?? searchParams.get("mode") ?? "create") as ManageMode;
  const id = propId ?? searchParams.get("id");

  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";

  const [formData, setFormData] = useState<RestaurantOrderFormData>(emptyRestaurantFormData("RETURN"));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (mode === "create") {
      setFormData(emptyRestaurantFormData("RETURN"));
      return;
    }
    setFormData(findRestaurantFormData(id != null ? String(id) : null));
  }, [id, mode]);

  const pageTitle = useMemo(() => {
    if (isViewMode) return "View Restaurant Refund";
    if (isEditMode) return "Edit Restaurant Refund";
    return "Create New Restaurant Refund";
  }, [isEditMode, isViewMode]);

  const updateForm = <K extends keyof RestaurantOrderFormData>(key: K, value: RestaurantOrderFormData[K]) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const updateDetail = <K extends keyof RestaurantOrderDetailFormData>(
    detailId: number,
    key: K,
    value: RestaurantOrderDetailFormData[K],
  ) => {
    setFormData((prev) => {
      const details = prev.details.map((detail) => {
        if (detail.id !== detailId) return detail;
        const updated = { ...detail, [key]: value };
        if (key === "quantity" || key === "unitPrice") {
          const qty = Number(updated.quantity ?? 0);
          const price = Number(updated.unitPrice ?? 0);
          return { ...updated, lineTotal: qty * price };
        }
        return updated;
      });

      const totalAmount = details.reduce((sum, d) => sum + Number(d.lineTotal ?? 0), 0);
      return { ...prev, details, totalAmount };
    });
  };

  const updatePayment = <K extends keyof RestaurantPaymentFormData>(
    paymentId: number,
    key: K,
    value: RestaurantPaymentFormData[K],
  ) => {
    setFormData((prev) => {
      const payments = prev.payments.map((p) => (p.id === paymentId ? { ...p, [key]: value } : p));
      return { ...prev, payments };
    });
  };

  const addDetail = () => setFormData((prev) => ({ ...prev, details: [...prev.details, createRestaurantDetail(Date.now())] }));
  const removeDetail = (id: number) => setFormData((prev) => {
    const details = prev.details.filter((d) => d.id !== id);
    return { ...prev, details: details.length ? details : [createRestaurantDetail(1)] };
  });

  const addPayment = () => setFormData((prev) => ({ ...prev, payments: [...prev.payments, createRestaurantPayment(Date.now())] }));
  const removePayment = (id: number) => setFormData((prev) => {
    const payments = prev.payments.filter((p) => p.id !== id);
    return { ...prev, payments: payments.length ? payments : [createRestaurantPayment(1)] };
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isViewMode) return router.back();

    // Validate quantities against reference order
    if (formData.referenceOrderId) {
      const validationError = validateReturnQuantity(formData.referenceOrderId, formData.details);
      if (validationError) {
        setError(validationError);
        return;
      }
    } else {
      setError("You must select a reference Restaurant Order to perform a refund.");
      return;
    }

    setError(null);
    console.log("Saving Restaurant Return:", formData);
    router.push("/restaurant-pos/returns");
  };

  const totalPayment = formData.payments.reduce((sum, p) => sum + Number(p.amount ?? 0), 0);

  return (
    <form onSubmit={handleSubmit} className="min-h-screen bg-white px-10 pb-36 font-sans">
      <div className="sticky left-0 right-0 top-0 z-10 mx-auto flex items-center justify-between bg-white py-10">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">{pageTitle}</h1>
        </div>
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => router.back()} className="flex items-center gap-2 rounded-lg px-5 py-2 text-xs font-bold uppercase text-slate-500 hover:bg-slate-50">
            <Undo2 size={16} /> Back
          </button>
          {!isViewMode && (
            <button type="submit" className="flex items-center gap-2 rounded-lg bg-red-600 px-5 py-2 text-xs font-bold uppercase text-white hover:bg-red-700">
              <Save size={16} /> Save Refund
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="mb-6 flex items-center gap-2 rounded-lg bg-red-50 p-4 text-sm font-semibold text-red-600 border border-red-100">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      <div className="mx-auto grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <FormSection title="Refund Header" fields={headerFields} formData={formData} disabled={isViewMode} onChange={updateForm} />
          <ListSection title="Refunded Items" fields={lineFields} data={formData.details} disabled={isViewMode} onAdd={addDetail} onRemove={removeDetail} onChange={updateDetail} />
          <ListSection title="Refunds Issued" fields={paymentFields} data={formData.payments} disabled={isViewMode} onAdd={addPayment} onRemove={removePayment} onChange={updatePayment} />
        </div>

        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <h3 className="mb-6 text-sm font-bold uppercase text-slate-800">Refund Summary</h3>
            <div className="space-y-3 text-xs text-slate-500">
              <div className="flex justify-between p-4 bg-slate-50 rounded-xl"><span className="font-bold">Total Refund Due</span><span className="font-black text-red-600">{formData.totalAmount}</span></div>
              <div className="flex justify-between p-4 bg-slate-50 rounded-xl"><span className="font-bold">Total Refund Issued</span><span className="font-black text-red-600">{totalPayment}</span></div>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}

export default function ReturnsForm(props: ReturnsFormProps = {}) {
  return (
    <React.Suspense fallback={<div className="min-h-screen bg-white p-10 text-center text-sm text-slate-400">Loading refund form...</div>}>
      <ReturnsFormContent {...props} />
    </React.Suspense>
  );
}

function FormSection({ title, fields, formData, disabled, onChange }: any) {
  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm">
      <h3 className="mb-6 text-sm font-bold uppercase tracking-tight text-slate-800">{title}</h3>
      <div className="grid grid-cols-2 gap-6">
        {fields.map((field: any) => (
          <div key={field.key} className={field.colSpan === "full" ? "col-span-2" : ""}>
            <Field field={field} value={formData[field.key]} disabled={disabled} onChange={(v: any) => onChange(field.key, v)} />
          </div>
        ))}
      </div>
    </div>
  );
}

function ListSection({ title, fields, data, disabled, onAdd, onRemove, onChange }: any) {
  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm">
      <div className="mb-6 flex justify-between items-center">
        <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">{title}</h3>
        {!disabled && <button type="button" onClick={onAdd} className="bg-slate-800 text-white px-3 py-1.5 rounded text-xs font-bold uppercase"><Plus size={14} className="inline mr-1" />Add</button>}
      </div>
      <div className="space-y-4">
        {data.map((item: any, idx: number) => (
          <div key={item.id} className="p-4 bg-slate-50 rounded-xl">
            <div className="flex justify-between mb-4 text-xs font-bold uppercase text-slate-500">
              <span>Item #{idx + 1}</span>
              {!disabled && data.length > 1 && <button type="button" onClick={() => onRemove(item.id)} className="erp-delete-icon-button"><Trash2 size={16} /></button>}
            </div>
            <div className="grid grid-cols-2 gap-4">
              {fields.map((f: any) => <Field key={f.key} field={f} value={item[f.key]} disabled={disabled} onChange={(v: any) => onChange(item.id, f.key, v)} />)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Field({ field, value, disabled, onChange }: any) {
  const inputClasses = "w-full rounded-xl border border-slate-200 px-4 py-2 text-sm disabled:bg-slate-50 focus:border-red-600 focus:ring-1 focus:ring-red-600 outline-none";
  return (
    <div>
      <label className="block mb-1 text-xs font-bold uppercase text-slate-500">{field.label}</label>
      {field.type === "select" ? (
        field.searchable ? (
          <SearchableSelect disabled={disabled} value={value || ""} onChange={(e) => onChange(e.target.value)} className={inputClasses}>
            <option value="">Select...</option>
            {field.options?.map((o: any) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </SearchableSelect>
        ) : (
          <select disabled={disabled} value={value || ""} onChange={(e) => onChange(e.target.value)} className={inputClasses}>
            <option value="">Select...</option>
            {field.options?.map((o: any) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        )
      ) : (
        <input type={field.type} disabled={disabled} value={value || ""} onChange={(e) => onChange(field.type === "number" ? Number(e.target.value) : e.target.value)} className={inputClasses} />
      )}
    </div>
  );
}
