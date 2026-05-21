"use client";

import React, { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronDown, Package, Save, Undo2 } from "lucide-react";
import type { ProductFormData, InventoryFieldConfig } from "@/types/inventory/inventory";
import { findProductFormData, emptyProductFormData, inventorySelectOptions } from "@/services/inventory/inventory-service";

type ManageMode = "create" | "edit" | "view";

const formSections: Array<{ title: string; description?: string; fields: InventoryFieldConfig[] }> = [
  { title: "Product Profile", description: "Basic product identity and costing method.", fields: [
    { key: "sku", label: "SKU", type: "text", required: true }, 
    { key: "name", label: "Name", type: "text", required: true }, 
    { key: "productType", label: "Product Type", type: "select", options: inventorySelectOptions.productTypes }, 
    { key: "baseUom", label: "Base UOM", type: "select", options: inventorySelectOptions.uoms }, 
    { key: "costingMethod", label: "Costing Method", type: "select", options: inventorySelectOptions.costingMethods }
  ] },
  { title: "Accounting", description: "Account mapping for inventory, COGS and sales.", fields: [
    { key: "inventoryAccount", label: "Inventory Account", type: "text" }, 
    { key: "cogsAccount", label: "COGS Account", type: "text" }, 
    { key: "salesAccount", label: "Sales Account", type: "text" }
  ] },
  { title: "Price & Supplier", description: "Pricing validity and supplier reference.", fields: [
    { key: "priceType", label: "Price Type", type: "select", options: [{ value: "COST", label: "Cost" }, { value: "RETAIL", label: "Retail" }, { value: "WHOLESALE", label: "Wholesale" }] }, 
    { key: "currency", label: "Currency", type: "text" }, 
    { key: "price", label: "Price", type: "number" }, 
    { key: "validFrom", label: "Valid From", type: "date" }, 
    { key: "validTo", label: "Valid To", type: "date" }, 
    { key: "supplier", label: "Supplier", type: "select", options: inventorySelectOptions.businessPartners }, 
    { key: "supplierSku", label: "Supplier SKU", type: "text" }, 
    { key: "costPrice", label: "Cost Price", type: "number" }, 
    { key: "leadTimeDays", label: "Lead Time Days", type: "number" }
  ] },
  { title: "Inventory", description: "Warehouse stock quantity and reorder setup.", fields: [
    { key: "warehouse", label: "Warehouse", type: "select", options: inventorySelectOptions.warehouses }, 
    { key: "quantity", label: "Quantity", type: "number" }, 
    { key: "reservedQty", label: "Reserved Qty", type: "number" }, 
    { key: "reorderLevel", label: "Reorder Level", type: "number" }
  ] },
  { title: "Attributes, Batch & Media", description: "Product attribute, batch, serial, image and tax details.", fields: [
    { key: "attribute", label: "Attribute", type: "text" }, 
    { key: "attributeValue", label: "Attribute Value", type: "textarea" }, 
    { key: "batchNo", label: "Batch No", type: "text" }, 
    { key: "expiryDate", label: "Expiry Date", type: "date" }, 
    { key: "serialNo", label: "Serial No", type: "text" }, 
    { key: "imageUrl", label: "Image URL", type: "textarea", colSpan: "full" }, 
    { key: "tax", label: "Product Tax", type: "select", options: inventorySelectOptions.taxes }
  ] }
];

const sidebarControlGroups: Array<{
  title: string;
  fields: Array<{ key: keyof ProductFormData; label: string }>;
}> = [
  {
    title: "Tracking Controls",
    fields: [
      { key: "serialTracked", label: "Serial Tracked" },
      { key: "batchTracked", label: "Batch Tracked" },
      { key: "isBatchManaged", label: "Batch Managed" },
      { key: "isSerialManaged", label: "Serial Managed" },
    ],
  },
  {
    title: "Commercial Flags",
    fields: [
      { key: "inventoryItem", label: "Inventory Item" },
      { key: "purchasable", label: "Purchasable" },
      { key: "saleable", label: "Saleable" },
    ],
  },
  {
    title: "Media Controls",
    fields: [{ key: "isPrimary", label: "Primary Image" }],
  },
];

export default function ProductManagePage() {
  const searchParams = useSearchParams();

  const mode = (searchParams.get("mode") ?? "create") as ManageMode;
  const id = searchParams.get("id");

  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";

  const pageTitle = useMemo(() => {
    if (isViewMode) return "View Product";
    if (isEditMode) return "Edit Product";
    return "Create New Product";
  }, [isEditMode, isViewMode]);

  const initialFormData = useMemo(
    () => (mode === "create" ? emptyProductFormData : findProductFormData(id)),
    [id, mode],
  );

  return (
    <ProductManageForm
      key={`${mode}:${id ?? "new"}`}
      id={id}
      pageTitle={pageTitle}
      isViewMode={isViewMode}
      isEditMode={isEditMode}
      initialFormData={initialFormData}
    />
  );
}

function ProductManageForm({
  id,
  pageTitle,
  isViewMode,
  isEditMode,
  initialFormData,
}: {
  id: string | null;
  pageTitle: string;
  isViewMode: boolean;
  isEditMode: boolean;
  initialFormData: ProductFormData;
}) {
  const router = useRouter();
  const [formData, setFormData] = useState<ProductFormData>(initialFormData);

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
          {sidebarControlGroups.map((group) => (
            <SidebarControlCard
              key={group.title}
              title={group.title}
              fields={group.fields}
              values={formData}
              disabled={isViewMode}
              onChange={updateForm}
            />
          ))}
        </div>
      </div>
    </form>
  );
}

function SidebarControlCard({
  title,
  fields,
  values,
  disabled,
  onChange,
}: {
  title: string;
  fields: Array<{ key: keyof ProductFormData; label: string }>;
  values: ProductFormData;
  disabled: boolean;
  onChange: <K extends keyof ProductFormData>(key: K, value: ProductFormData[K]) => void;
}) {
  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
      <div className="mb-6 flex items-center gap-2">
        <Package size={18} className="text-accent-blue" />
        <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">{title}</h3>
      </div>

      <div className="space-y-4">
        {fields.map((field) => (
          <label
            key={field.key}
            className="group flex cursor-pointer items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-4 transition-all hover:bg-white"
          >
            <div className="pr-4">
              <p className="text-xs font-bold uppercase tracking-tighter text-slate-700">
                {field.label}
              </p>
            </div>
            <input
              type="checkbox"
              disabled={disabled}
              checked={Boolean(values[field.key])}
              onChange={(event) => onChange(field.key, event.target.checked as ProductFormData[typeof field.key])}
              className="h-5 w-5 shrink-0 rounded-md border-slate-300 accent-accent-blue disabled:cursor-not-allowed"
            />
          </label>
        ))}
      </div>
    </div>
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


