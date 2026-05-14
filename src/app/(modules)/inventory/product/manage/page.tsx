"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, ChevronDown, Package, Save, Undo2 } from "lucide-react";
import type { ProductFormData, InventoryFieldConfig } from "@/types/inventory/inventory";
import { findProductFormData, emptyProductFormData, inventorySelectOptions } from "@/services/inventory/inventory-service";

type ManageMode = "create" | "edit" | "view";

const formSections: Array<{ title: string; description?: string; fields: InventoryFieldConfig[] }> = [
  { title: "Product Profile", description: "Basic product identity and costing method.", fields: [{ key: "sku", label: "SKU", type: "text", required: true }, { key: "name", label: "Name", type: "text", required: true }, { key: "productType", label: "Product Type", type: "select", options: inventorySelectOptions.productTypes }, { key: "baseUom", label: "Base UOM", type: "select", options: inventorySelectOptions.uoms }, { key: "costingMethod", label: "Costing Method", type: "select", options: inventorySelectOptions.costingMethods }] },
  { title: "Tracking & Flags", description: "Control inventory, purchase, sales, batch and serial behavior.", fields: [{ key: "serialTracked", label: "Serial Tracked", type: "checkbox" }, { key: "batchTracked", label: "Batch Tracked", type: "checkbox" }, { key: "isBatchManaged", label: "Batch Managed", type: "checkbox" }, { key: "isSerialManaged", label: "Serial Managed", type: "checkbox" }, { key: "inventoryItem", label: "Inventory Item", type: "checkbox" }, { key: "purchasable", label: "Purchasable", type: "checkbox" }, { key: "saleable", label: "Saleable", type: "checkbox" }] },
  { title: "Accounting", description: "Account mapping for inventory, COGS and sales.", fields: [{ key: "inventoryAccount", label: "Inventory Account", type: "text" }, { key: "cogsAccount", label: "COGS Account", type: "text" }, { key: "salesAccount", label: "Sales Account", type: "text" }] },
  { title: "Price & Supplier", description: "Pricing validity and supplier reference.", fields: [{ key: "priceType", label: "Price Type", type: "select", options: [{ value: "COST", label: "Cost" }, { value: "RETAIL", label: "Retail" }, { value: "WHOLESALE", label: "Wholesale" }] }, { key: "currency", label: "Currency", type: "text" }, { key: "price", label: "Price", type: "number" }, { key: "validFrom", label: "Valid From", type: "date" }, { key: "validTo", label: "Valid To", type: "date" }, { key: "supplier", label: "Supplier", type: "select", options: inventorySelectOptions.businessPartners }, { key: "supplierSku", label: "Supplier SKU", type: "text" }, { key: "costPrice", label: "Cost Price", type: "number" }, { key: "leadTimeDays", label: "Lead Time Days", type: "number" }] },
  { title: "Inventory", description: "Warehouse stock quantity and reorder setup.", fields: [{ key: "warehouse", label: "Warehouse", type: "select", options: inventorySelectOptions.warehouses }, { key: "quantity", label: "Quantity", type: "number" }, { key: "reservedQty", label: "Reserved Qty", type: "number" }, { key: "reorderLevel", label: "Reorder Level", type: "number" }] },
  { title: "Attributes, Batch & Media", description: "Product attribute, batch, serial, image and tax details.", fields: [{ key: "attribute", label: "Attribute", type: "text" }, { key: "attributeValue", label: "Attribute Value", type: "textarea" }, { key: "batchNo", label: "Batch No", type: "text" }, { key: "expiryDate", label: "Expiry Date", type: "date" }, { key: "serialNo", label: "Serial No", type: "text" }, { key: "imageUrl", label: "Image URL", type: "textarea", colSpan: "full" }, { key: "isPrimary", label: "Primary Image", type: "checkbox" }, { key: "tax", label: "Product Tax", type: "select", options: inventorySelectOptions.taxes }] }
];

export default function ProductManagePage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const mode = (searchParams.get("mode") ?? "create") as ManageMode;
  const id = searchParams.get("id");

  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";
  const [formData, setFormData] = useState<ProductFormData>(emptyProductFormData);

  useEffect(() => {
    if (mode === "create") {
      setFormData(emptyProductFormData);
      return;
    }

    setFormData(findProductFormData(id));
  }, [id, mode]);

  const pageTitle = useMemo(() => {
    if (isViewMode) return "View Product";
    if (isEditMode) return "Edit Product";
    return "Create New Product";
  }, [isEditMode, isViewMode]);

  const updateForm = <K extends keyof ProductFormData>(key: K, value: ProductFormData[K]) => {
    setFormData((previous) => ({ ...previous, [key]: value }));
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    if (isViewMode) {
      router.back();
      return;
    }

    console.log(isEditMode ? "Updating inventory record:" : "Creating inventory record:", { id, ...formData });
    router.push("/inventory/product");
  };

  return (
    <form onSubmit={handleSubmit} className="min-h-screen bg-white px-10 pb-36 font-sans">
      <div className="sticky left-0 right-0 top-0 z-10 mx-auto flex items-center justify-between bg-white py-10">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">{pageTitle}</h1>
          <p className="text-xs font-medium text-slate-500">Create product master data from product page backend fields.</p>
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
          {formSections.map((section) => (
            <InventoryFormSection
              key={section.title}
              title={section.title}
              description={section.description}
              fields={section.fields}
              formData={formData}
              disabled={isViewMode}
              onChange={updateForm}
            />
          ))}

        </div>

        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
            <div className="mb-6 flex items-center gap-2">
              <Package size={18} className="text-accent-blue" />
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Record Setup</h3>
            </div>
            <div className="space-y-3 text-xs leading-relaxed text-slate-500">
              <p>This form uses inventory service-layer static data for now.</p>
              <div className="rounded-xl border border-blue-100 bg-blue-50 p-4 text-blue-700/80">
                <div className="mb-2 flex items-center gap-2 font-black uppercase tracking-widest">
                  <AlertCircle size={16} /> Backend Ready
                </div>
                Replace the service function with ERP API integration when backend endpoints are ready.
              </div>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}

function InventoryFormSection<T extends object>({
  title,
  description,
  fields,
  formData,
  disabled,
  onChange,
}: {
  title: string;
  description?: string;
  fields: InventoryFieldConfig[];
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
          <InventoryField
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

function InventoryField({
  field,
  value,
  disabled,
  onChange,
}: {
  field: InventoryFieldConfig;
  value: unknown;
  disabled: boolean;
  onChange: (value: string | boolean) => void;
}) {
  const inputClasses =
    "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";
  const wrapperClass = field.colSpan === "full" ? "md:col-span-2" : "";

  if (field.type === "checkbox") {
    return (
      <label className={`${wrapperClass} group flex cursor-pointer items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-4 transition-all hover:bg-white`}>
        <div>
          <p className="text-xs font-bold uppercase tracking-tighter text-slate-700">{field.label}</p>
          <p className="text-[10px] text-slate-500">Toggle this option for the record.</p>
        </div>
        <input
          type="checkbox"
          disabled={disabled}
          checked={Boolean(value)}
          onChange={(event) => onChange(event.target.checked)}
          className="h-5 w-5 rounded-md border-slate-300 accent-accent-blue disabled:cursor-not-allowed"
        />
      </label>
    );
  }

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
          rows={4}
          className={inputClasses}
        />
      ) : (
        <input
          type={field.type}
          disabled={disabled}
          value={String(value ?? "")}
          onChange={(event) => onChange(event.target.value)}
          placeholder={field.placeholder ?? `Enter ${field.label.toLowerCase()}`}
          className={inputClasses}
        />
      )}
    </div>
  );
}


