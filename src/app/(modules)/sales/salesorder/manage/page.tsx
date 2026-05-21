"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronDown, Package, Plus, Save, Trash2, Undo2 } from "lucide-react";
import type { SalesOrderFormData, SalesOrderDetailFormData, SalesFieldConfig } from "@/types/sales/sales";
import {
  emptySalesOrderFormData,
  findSalesOrderFormData,
  createSalesOrderDetail,
  salesSelectOptions,
} from "@/services/sales/sales-service";

type ManageMode = "create" | "edit" | "view";


const orderStatusOptions = [
  { value: "DRAFT", label: "Draft" },
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "SHIPPED", label: "Shipped" },
  { value: "INVOICED", label: "Invoiced" },
  { value: "CANCELLED", label: "Cancelled" },
];
const orderTypeOptions = [
  { value: "STANDARD", label: "Standard" },
  { value: "RETURN", label: "Return" },
];

const headerFields: SalesFieldConfig[] = [
  { key: "orderNo", label: "Order No", type: "text"},
  // { key: "orderNo", label: "Order No", type: "text", colSpan: "full" },
  { key: "orderDate", label: "Order Date", type: "date" },
  { key: "status", label: "Status", type: "select", options: orderStatusOptions },
  { key: "customer", label: "Customer", type: "select", options: salesSelectOptions.customers },
  { key: "warehouse", label: "Warehouse", type: "select", options: salesSelectOptions.warehouses },
  { key: "orderType", label: "Order Type", type: "select", options: orderTypeOptions },
  { key: "referenceOrder", label: "Reference Order", type: "select", options: salesSelectOptions.referenceOrders },
  { key: "totalAmount", label: "Total Amount", type: "number" },
];

const lineFields: SalesFieldConfig[] = [
  { key: "product", label: "Product", type: "select", options: salesSelectOptions.products },
  { key: "quantity", label: "Quantity", type: "number" },
  { key: "shippedQuantity", label: "Shipped Quantity", type: "number" },
  { key: "returnedQuantity", label: "Returned Quantity", type: "number" },
  { key: "unitPrice", label: "Unit Price", type: "number" },
  { key: "lineTotal", label: "Line Total", type: "number" },
];

export default function OrderManagePage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const mode = (searchParams.get("mode") ?? "create") as ManageMode;
  const id = searchParams.get("id");

  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";

  const [formData, setFormData] = useState<SalesOrderFormData>(emptySalesOrderFormData);

  useEffect(() => {
    if (mode === "create") {
      setFormData(emptySalesOrderFormData);
      return;
    }

    setFormData(findSalesOrderFormData(id));
  }, [id, mode]);

  const pageTitle = useMemo(() => {
    if (isViewMode) return "View Sales Order";
    if (isEditMode) return "Edit Sales Order";
    return "Create New Sales Order";
  }, [isEditMode, isViewMode]);

  const updateForm = <K extends keyof SalesOrderFormData>(key: K, value: SalesOrderFormData[K]) => {
    setFormData((previous) => ({ ...previous, [key]: value }));
  };

  const updateDetail = <K extends keyof SalesOrderDetailFormData>(
    detailId: number,
    key: K,
    value: SalesOrderDetailFormData[K],
  ) => {
    setFormData((previous) => {
      const details = previous.details.map((detail) => {
        if (detail.id !== detailId) return detail;
        const updated = { ...detail, [key]: value };
        if (key === "quantity" || key === "unitPrice") {
          const quantity = Number((updated as { quantity?: number }).quantity ?? 0);
          const unitPrice = Number((updated as { unitPrice?: number }).unitPrice ?? 0);
          if ("lineTotal" in updated) {
            return { ...updated, lineTotal: quantity * unitPrice };
          }
        }
        return updated;
      });

      const totalAmount = details.reduce((total, detail) => total + Number((detail as { lineTotal?: number }).lineTotal ?? 0), 0);

      return {
        ...previous,
        details,
        ...("totalAmount" in previous ? { totalAmount } : {}),
      };
    });
  };

  const addDetail = () => {
    setFormData((previous) => ({
      ...previous,
      details: [...previous.details, createSalesOrderDetail(Date.now())],
    }));
  };

  const removeDetail = (detailId: number) => {
    setFormData((previous) => {
      const details = previous.details.filter((detail) => detail.id !== detailId);
      const safeDetails = details.length > 0 ? details : [createSalesOrderDetail(1)];
      const totalAmount = safeDetails.reduce((total, detail) => total + Number((detail as { lineTotal?: number }).lineTotal ?? 0), 0);

      return {
        ...previous,
        details: safeDetails,
        ...("totalAmount" in previous ? { totalAmount } : {}),
      };
    });
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    if (isViewMode) {
      router.back();
      return;
    }

    console.log(isEditMode ? "Updating sales document:" : "Creating sales document:", { id, ...formData });
    router.push("/sales/salesorder");
  };

  return (
    <form onSubmit={handleSubmit} className="min-h-screen bg-white px-10 pb-36 font-sans">
      <div className="sticky left-0 right-0 top-0 z-10 mx-auto flex items-center justify-between bg-white py-10">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">{pageTitle}</h1>
          <p className="text-xs font-medium text-slate-500">Confirm customer sales order with order line details.</p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="flex items-center gap-2 rounded-lg px-5 py-2 text-xs font-bold uppercase text-slate-500 transition-all hover:bg-slate-50"
          >
            <Undo2 size={16} />
            {isViewMode ? "Back" : "Discard"}
          </button>

          {!isViewMode && (
            <button
              type="submit"
              className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700"
            >
              <Save size={16} />
              {isEditMode ? "Update now" : "Save now"}
            </button>
          )}
        </div>
      </div>

      <div className="mx-auto grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <SalesFormSection
            title="Sales Order Header"
            description="Main document information and customer/warehouse references."
            fields={headerFields}
            formData={formData}
            disabled={isViewMode}
            onChange={updateForm}
          />

          <SalesDetailSection
            title="Order Lines"
            description="Add ordered products and track shipped/returned quantities."
            fields={lineFields}
            details={formData.details}
            disabled={isViewMode}
            onAdd={addDetail}
            onRemove={removeDetail}
            onChange={updateDetail}
          />
        </div>

        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
            <div className="mb-6 flex items-center gap-2">
              <Package size={18} className="text-accent-blue" />
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Document Summary</h3>
            </div>
            <div className="space-y-3 text-xs leading-relaxed text-slate-500">
              <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-4">
                <span className="font-bold uppercase text-slate-500">Lines</span>
                <span className="font-black text-slate-900">{formData.details.length}</span>
              </div>
              {"totalAmount" in formData && (
                <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-4">
                  <span className="font-bold uppercase text-slate-500">Total</span>
                  <span className="font-black text-slate-900">{formatCurrency(Number(formData.totalAmount ?? 0))}</span>
                </div>
              )}

            </div>
          </div>
        </div>
      </div>
    </form>
  );
}

function SalesFormSection<T extends object>({
  title,
  description,
  fields,
  formData,
  disabled,
  onChange,
}: {
  title: string;
  description?: string;
  fields: SalesFieldConfig[];
  formData: T;
  disabled: boolean;
  onChange: <K extends keyof T>(key: K, value: T[K]) => void;
}) {
  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
      <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
        <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
          <Package size={18} />
        </div>
        <div>
          <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">{title}</h3>
          {description && <p className="text-xs text-slate-500">{description}</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {fields.map((field) => (
          <SalesField
            key={field.key}
            field={field}
            value={formData[field.key as keyof T]}
            disabled={disabled}
            onChange={(value) => onChange(field.key as keyof T, value as T[keyof T])}
          />
        ))}
      </div>
    </div>
  );
}

function SalesDetailSection({
  title,
  description,
  fields,
  details,
  disabled,
  onAdd,
  onRemove,
  onChange,
}: {
  title: string;
  description: string;
  fields: SalesFieldConfig[];
  details: SalesOrderDetailFormData[];
  disabled: boolean;
  onAdd: () => void;
  onRemove: (detailId: number) => void;
  onChange: <K extends keyof SalesOrderDetailFormData>(detailId: number, key: K, value: SalesOrderDetailFormData[K]) => void;
}) {
  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
      <div className="mb-8 flex items-center justify-between gap-4 border-b border-slate-50 pb-4">
        <div className="flex items-center gap-2">
          <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
            <Package size={18} />
          </div>
          <div>
            <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">{title}</h3>
            <p className="text-xs text-slate-500">{description}</p>
          </div>
        </div>
        {!disabled && (
          <button
            type="button"
            onClick={onAdd}
            className="flex items-center gap-2 rounded-lg bg-accent-blue px-4 py-2 text-xs font-bold uppercase text-white transition-all hover:bg-blue-700"
          >
            <Plus size={14} /> Add Line
          </button>
        )}
      </div>

      <div className="space-y-5">
        {details.map((detail, index) => (
          <div key={detail.id} className="rounded-2xl border border-slate-100 bg-slate-50/40 p-5">
            <div className="mb-5 flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-widest text-slate-500">Line #{index + 1}</span>
              {!disabled && details.length > 1 && (
                <button
                  type="button"
                  onClick={() => onRemove(detail.id)}
                  className="rounded-lg p-2 text-red-500 hover:bg-red-50"
                >
                  <Trash2 size={16} />
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {fields.map((field) => (
                <SalesField
                  key={field.key}
                  field={field}
                  value={detail[field.key as keyof SalesOrderDetailFormData]}
                  disabled={disabled}
                  onChange={(value) => onChange(detail.id, field.key as keyof SalesOrderDetailFormData, value as SalesOrderDetailFormData[keyof SalesOrderDetailFormData])}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function SalesField({
  field,
  value,
  disabled,
  onChange,
}: {
  field: SalesFieldConfig;
  value: unknown;
  disabled: boolean;
  onChange: (value: string | number) => void;
}) {
  const inputClasses =
    "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";
  const wrapperClass = field.colSpan === "full" ? "md:col-span-2" : "";

  return (
    <div className={wrapperClass}>
      <label className="mb-1.5 ml-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
        {field.label}
      </label>

      {field.type === "select" ? (
        <div className="relative">
          <select
            disabled={disabled}
            value={String(value ?? "")}
            onChange={(event) => onChange(event.target.value)}
            className={`${inputClasses} appearance-none pr-10`}
          >
            <option value="">Select {field.label}</option>
            {field.options?.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
        </div>
      ) : field.type === "textarea" ? (
        <textarea
          disabled={disabled}
          value={String(value ?? "")}
          onChange={(event) => onChange(event.target.value)}
          placeholder={field.placeholder ?? `Enter ${field.label.toLowerCase()}`}
          rows={3}
          className={inputClasses}
        />
      ) : (
        <input
          type={field.type}
          disabled={disabled}
          value={String(value ?? "")}
          onChange={(event) => onChange(field.type === "number" ? Number(event.target.value) : event.target.value)}
          placeholder={field.placeholder ?? `Enter ${field.label.toLowerCase()}`}
          className={inputClasses}
        />
      )}
    </div>
  );
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "BDT", maximumFractionDigits: 0 }).format(value);
}
