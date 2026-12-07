"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Save, Trash2, Undo2, CalendarClock } from "lucide-react";
import type { RestaurantOrderFormData, RestaurantOrderDetailFormData, RestaurantPaymentFormData, RestaurantFieldConfig } from "@/types/restaurant-pos/restaurant";
import { emptyRestaurantFormData, findRestaurantFormData, createRestaurantDetail, createRestaurantPayment, restaurantSelectOptions } from "@/services/restaurant-pos/restaurant-service";

type ManageMode = "create" | "edit" | "view";

const statusOptions = [
  { value: "NEW", label: "New" },
  { value: "KOT_SENT", label: "KOT Sent" },
  { value: "SERVED", label: "Served" },
  { value: "BILLED", label: "Billed" },
  { value: "PAID", label: "Paid" },
  { value: "CANCELLED", label: "Cancelled" },
];

const headerFields: RestaurantFieldConfig[] = [
  { key: "orderNo", label: "Order No", type: "text" },
  { key: "orderDate", label: "Order Date", type: "date" },
  { key: "orderType", label: "Order Type", type: "select", options: restaurantSelectOptions.orderTypes },
  { key: "status", label: "Status", type: "select", options: statusOptions },
  { key: "customer", label: "Customer", type: "select", options: restaurantSelectOptions.customers },
  { key: "warehouse", label: "Kitchen/Warehouse", type: "select", options: restaurantSelectOptions.warehouses },
  { key: "tableNumber", label: "Table Number", type: "select", options: restaurantSelectOptions.tables },
  { key: "waiterId", label: "Waiter", type: "select", options: restaurantSelectOptions.waiters },
];

const preOrderField: RestaurantFieldConfig = { key: "eventDateTime", label: "Event Date & Time", type: "datetime-local", colSpan: "full" };

const lineFields: RestaurantFieldConfig[] = [
  { key: "product", label: "Menu Item", type: "select", options: restaurantSelectOptions.products },
  { key: "quantity", label: "Quantity", type: "number" },
  { key: "unitPrice", label: "Unit Price", type: "number" },
  { key: "lineTotal", label: "Line Total", type: "number" },
];

const paymentFields: RestaurantFieldConfig[] = [
  { key: "paymentMode", label: "Payment Mode", type: "select", options: restaurantSelectOptions.paymentModes },
  { key: "amount", label: "Amount", type: "number" },
  { key: "referenceNumber", label: "Ref Number (Card/MFS)", type: "text" },
];

export default function RestaurantOrdersManagePage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const mode = (propMode ?? searchParams.get("mode") ?? "create") as ManageMode;
  const id = propId ?? searchParams.get("id");

  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";

  const [formData, setFormData] = useState<RestaurantOrderFormData>(emptyRestaurantFormData("SALES"));

  useEffect(() => {
    if (mode === "create" || !id) {
      setFormData(emptyRestaurantFormData("SALES"));
      return;
    }
    setFormData(findRestaurantFormData(id));
  }, [id, mode]);

  const pageTitle = useMemo(() => {
    if (isViewMode) return "View Restaurant Order";
    if (isEditMode) return "Edit Restaurant Order";
    return "Create New Restaurant Order";
  }, [isEditMode, isViewMode]);

  const updateForm = <K extends keyof RestaurantOrderFormData>(
    key: K,
    value: RestaurantOrderFormData[K]
  ) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const updateDetail = <K extends keyof RestaurantOrderDetailFormData>(
    detailId: number,
    key: K,
    value: RestaurantOrderDetailFormData[K]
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
    value: RestaurantPaymentFormData[K]
  ) => {
    setFormData((prev) => {
      const payments = prev.payments.map((p) => (p.id === paymentId ? { ...p, [key]: value } : p));
      return { ...prev, payments };
    });
  };

  const addDetail = () => {
    setFormData((prev) => ({
      ...prev,
      details: [...prev.details, createRestaurantDetail(Date.now() + Math.random())],
    }));
  };

  const removeDetail = (detailId: number) => {
    setFormData((prev) => {
      const details = prev.details.filter((d) => d.id !== detailId);
      const totalAmount = Number(
        details.reduce((sum, d) => sum + Number(d.lineTotal ?? 0), 0).toFixed(2)
      );
      return { ...prev, details, totalAmount };
    });
  };

  const addPayment = () => {
    setFormData((prev) => ({
      ...prev,
      payments: [...prev.payments, createRestaurantPayment(Date.now() + Math.random())],
    }));
  };

  const removePayment = (paymentId: number) => {
    setFormData((prev) => ({
      ...prev,
      payments: prev.payments.filter((p) => p.id !== paymentId),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isViewMode) return router.back();
    console.log("Saving Restaurant Order:", formData);
    router.push("/restaurant-pos/orders");
  };

  const totalPayment = formData.payments.reduce((sum, p) => sum + Number(p.amount ?? 0), 0);

  // Dynamically include the PreOrder field if orderType is PRE_ORDER
  const currentHeaderFields = formData.orderType === "PRE_ORDER"
    ? [...headerFields, preOrderField]
    : headerFields;

  return (
    <form onSubmit={handleSubmit} className="min-h-screen bg-white px-10 pb-36 font-sans">
      {/* Top Action Bar */}
      <div className="sticky left-0 right-0 top-0 z-10 mx-auto flex items-center justify-between bg-white py-10 border-b border-slate-100">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">{pageTitle}</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {formData.orderNo ? `Order #${formData.orderNo}` : "Create a new restaurant dining or takeaway order"}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold uppercase text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <Undo2 size={16} /> Back
          </button>
          {!isViewMode && (
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 rounded-xl bg-accent-blue px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-blue-700 shadow-sm transition-all disabled:opacity-50"
            >
              {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
              {saving ? "Saving..." : "Save Order"}
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="mt-6 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs font-semibold text-rose-700">
          <AlertCircle size={16} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Form Content */}
      <div className="mt-8 mx-auto grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <FormSection
            title="Order Header"
            fields={currentHeaderFields}
            formData={formData}
            disabled={isViewMode}
            onChange={updateForm}
          />

          <ListSection
            title="Menu Items"
            fields={lineFields}
            data={formData.details}
            disabled={isViewMode}
            onAdd={addDetail}
            onRemove={removeDetail}
            onChange={updateDetail}
          />

          <ListSection
            title="Payments"
            fields={paymentFields}
            data={formData.payments}
            disabled={isViewMode}
            onAdd={addPayment}
            onRemove={removePayment}
            onChange={updatePayment}
          />
        </div>

        {/* Sidebar Summary */}
        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <h3 className="mb-6 text-sm font-bold uppercase text-slate-800">Summary</h3>
            <div className="space-y-3 text-xs text-slate-500">
              <div className="flex justify-between p-4 bg-slate-50 rounded-xl"><span className="font-bold">Total Bill</span><span className="font-black text-slate-900">{formData.totalAmount}</span></div>
              <div className="flex justify-between p-4 bg-slate-50 rounded-xl"><span className="font-bold">Total Paid</span><span className="font-black text-slate-900">{totalPayment}</span></div>
            </div>
            {formData.orderType === "PRE_ORDER" && formData.eventDateTime && (
              <div className="mt-6 p-4 border border-blue-100 bg-blue-50/50 rounded-2xl flex items-start gap-3">
                <CalendarClock className="text-accent-blue mt-0.5 shrink-0" size={18} />
                <div>
                  <p className="font-bold text-xs uppercase tracking-wider text-accent-blue mb-0.5">Pre-Order Event</p>
                  <p className="text-xs font-semibold text-slate-700">
                    {new Date(formData.eventDateTime).toLocaleString()}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </form>
  );
}

function FormSection({ title, fields, formData, disabled, onChange }: any) {
  return (
    <div className="rounded-3xl border border-slate-200/80 bg-white p-8 shadow-sm">
      <h3 className="mb-6 text-sm font-bold uppercase tracking-tight text-slate-800">{title}</h3>
      <div className="grid grid-cols-2 gap-6">
        {fields.map((field: any) => (
          <div key={field.key} className={field.colSpan === "full" ? "col-span-2" : ""}>
            <Field
              field={field}
              value={formData[field.key]}
              disabled={disabled}
              onChange={(v: any) => onChange(field.key, v)}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

function ListSection({ title, fields, data, disabled, onAdd, onRemove, onChange }: any) {
  return (
    <div className="rounded-3xl border border-slate-200/80 bg-white p-8 shadow-sm">
      <div className="mb-6 flex justify-between items-center">
        <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">{title}</h3>
        {!disabled && (
          <button
            type="button"
            onClick={onAdd}
            className="flex items-center gap-1.5 rounded-xl bg-accent-blue px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-blue-700 shadow-sm transition-all"
          >
            <Plus size={14} /> Add Line
          </button>
        )}
      </div>
      <div className="space-y-4">
        {data.map((item: any, idx: number) => (
          <div key={item.id} className="p-5 bg-slate-50/80 rounded-2xl border border-slate-200/60 shadow-xs">
            <div className="flex justify-between items-center mb-4 text-xs font-bold uppercase text-slate-500">
              <span>Item #{idx + 1}</span>
              {!disabled && data.length > 1 && (
                <button
                  type="button"
                  onClick={() => onRemove(item.id)}
                  title="Remove line"
                  className="rounded-lg p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                >
                  <Trash2 size={15} />
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {fields.map((f: any) => (
                <Field
                  key={f.key}
                  field={f}
                  value={item[f.key]}
                  disabled={disabled}
                  onChange={(v: any) => onChange(item.id, f.key, v)}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Field({ field, value, disabled, onChange }: any) {
  const inputClasses =
    "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 disabled:bg-slate-100 disabled:text-slate-500 focus:border-accent-blue focus:ring-1 focus:ring-accent-blue outline-none transition-all";

  return (
    <div>
      <label className="block mb-1 text-[11px] font-bold uppercase tracking-wider text-slate-500">
        {field.label}
      </label>
      {field.type === "select" ? (
        field.searchable ? (
          <SearchableSelect
            disabled={disabled}
            value={value !== undefined && value !== null ? String(value) : ""}
            onChange={(e) => onChange(e.target.value)}
            className={inputClasses}
            options={field.options || []}
            placeholder="Select..."
          />
        ) : (
          <select
            disabled={disabled}
            value={value !== undefined && value !== null ? String(value) : ""}
            onChange={(e) => onChange(e.target.value)}
            className={inputClasses}
          >
            <option value="">Select...</option>
            {field.options?.map((o: any) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        )
      ) : (
        <input
          type={field.type}
          disabled={disabled || field.key === "lineTotal"}
          value={value ?? ""}
          onChange={(e) =>
            onChange(field.type === "number" ? (e.target.value === "" ? "" : Number(e.target.value)) : e.target.value)
          }
          className={inputClasses}
        />
      )}
    </div>
  );
}
