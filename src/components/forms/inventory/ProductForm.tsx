"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Package, Save, Undo2 } from "lucide-react";
import type { InventoryFieldConfig, InventorySelectOption } from "@/types/inventory/inventory";
import type { ProductFormData } from "@/types/inventory/product";
import { fetchAttributes } from "@/services/inventory/attribute-service";
import { fetchBrands } from "@/services/inventory/brand-service";
import { fetchBusinessPartners } from "@/services/inventory/business-partner-service";
import { fetchCategories } from "@/services/inventory/category-service";
import { fetchTaxes } from "@/services/inventory/tax-service";
import { fetchUnitOfMeasures } from "@/services/inventory/unit-of-measure-service";
import { fetchWarehouseOptions } from "@/services/inventory/warehouse-service";
import {
  buildProductPayload,
  createProduct,
  emptyProductFormData,
  fetchCostingMethodOptions,
  fetchProductTypeOptions,
  getProductById,
  updateProduct,
} from "@/services/inventory/product-service";

type ManageMode = "create" | "edit" | "view";

type ProductFormProps = {
  mode?: ManageMode;
  id?: string | null;
};

type ProductSelectOptions = {
  productTypes: InventorySelectOption[];
  costingMethods: InventorySelectOption[];
  categories: InventorySelectOption[];
  brands: InventorySelectOption[];
  uoms: InventorySelectOption[];
  suppliers: InventorySelectOption[];
  warehouses: InventorySelectOption[];
  taxes: InventorySelectOption[];
  attributes: InventorySelectOption[];
};

const emptySelectOptions: ProductSelectOptions = {
  productTypes: [],
  costingMethods: [],
  categories: [],
  brands: [],
  uoms: [],
  suppliers: [],
  warehouses: [],
  taxes: [],
  attributes: [],
};

const priceTypeOptions: InventorySelectOption[] = [
  { value: "COST", label: "Cost" },
  { value: "RETAIL", label: "Retail" },
  { value: "WHOLESALE", label: "Wholesale" },
];

function toOption(value: string | number, label: string, meta?: string | number): InventorySelectOption {
  return { value: String(value), label, meta: meta === undefined ? undefined : String(meta) };
}

function buildFormSections(options: ProductSelectOptions): Array<{ title: string; description?: string; fields: InventoryFieldConfig[] }> {
  return [
    {
      title: "Product Profile",
      description: "Basic product identity, category and costing setup.",
      fields: [
        { key: "sku", label: "SKU", type: "text", required: true },
        { key: "name", label: "Name", type: "text", required: true },
        { key: "productType", label: "Product Type", type: "select", options: options.productTypes, required: true },
        { key: "category", label: "Category", type: "select", options: options.categories },
        { key: "brand", label: "Brand", type: "select", options: options.brands },
        { key: "baseUom", label: "Base UOM", type: "select", options: options.uoms },
        { key: "costingMethod", label: "Costing Method", type: "select", options: options.costingMethods },
      ],
    },
    {
      title: "Accounting",
      description: "Account mapping for inventory, COGS and sales.",
      fields: [
        { key: "inventoryAccount", label: "Inventory Account", type: "text" },
        { key: "cogsAccount", label: "COGS Account", type: "text" },
        { key: "salesAccount", label: "Sales Account", type: "text" },
      ],
    },
    {
      title: "Price & Supplier",
      description: "Pricing validity and supplier reference.",
      fields: [
        { key: "priceType", label: "Price Type", type: "select", options: priceTypeOptions },
        { key: "currency", label: "Currency", type: "text" },
        { key: "price", label: "Price", type: "number" },
        { key: "validFrom", label: "Valid From", type: "date" },
        { key: "validTo", label: "Valid To", type: "date" },
        { key: "supplier", label: "Supplier", type: "select", options: options.suppliers },
        { key: "supplierSku", label: "Supplier SKU", type: "text" },
        { key: "costPrice", label: "Cost Price", type: "number" },
        { key: "leadTimeDays", label: "Lead Time Days", type: "number" },
      ],
    },
    {
      title: "Inventory",
      description: "Warehouse stock quantity and reorder setup.",
      fields: [
        { key: "warehouse", label: "Warehouse", type: "select", options: options.warehouses },
        { key: "quantity", label: "Quantity", type: "number" },
        { key: "reservedQty", label: "Reserved Qty", type: "number" },
        { key: "reorderLevel", label: "Reorder Level", type: "number" },
      ],
    },
    {
      title: "Attributes, Batch & Media",
      description: "Product attribute, batch, serial, image and tax details.",
      fields: [
        { key: "attribute", label: "Attribute", type: "select", options: options.attributes },
        { key: "attributeValue", label: "Attribute Value", type: "textarea" },
        { key: "batchNo", label: "Batch No", type: "text" },
        { key: "expiryDate", label: "Expiry Date", type: "date" },
        { key: "serialNo", label: "Serial No", type: "text" },
        { key: "imageUrl", label: "Image URL", type: "textarea", colSpan: "full" },
        { key: "tax", label: "Product Tax", type: "select", options: options.taxes },
      ],
    },
  ];
}

const sidebarControlGroups: Array<{
  title: string;
  fields: Array<{ key: keyof ProductFormData; label: string }>;
}> = [
  {
    title: "Status Controls",
    fields: [{ key: "active", label: "Active" }],
  },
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

export default function ProductForm({ mode = "create", id = null }: ProductFormProps) {
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";

  const pageTitle = useMemo(() => {
    if (isViewMode) return "View Product";
    if (isEditMode) return "Edit Product";
    return "Create New Product";
  }, [isEditMode, isViewMode]);

  return (
    <ProductManageForm
      key={`${mode}:${id ?? "new"}`}
      id={id}
      pageTitle={pageTitle}
      isViewMode={isViewMode}
      isEditMode={isEditMode}
    />
  );
}

function ProductManageForm({
  id,
  pageTitle,
  isViewMode,
  isEditMode,
}: {
  id: string | null;
  pageTitle: string;
  isViewMode: boolean;
  isEditMode: boolean;
}) {
  const router = useRouter();
  const [formData, setFormData] = useState<ProductFormData>(emptyProductFormData);
  const [selectOptions, setSelectOptions] = useState<ProductSelectOptions>(emptySelectOptions);
  const [loading, setLoading] = useState(isEditMode || isViewMode);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadSelectOptions() {
      const [
        productTypesResult,
        costingMethodsResult,
        categoriesResult,
        brandsResult,
        uomsResult,
        suppliersResult,
        warehousesResult,
        taxesResult,
        attributesResult,
      ] = await Promise.allSettled([
        fetchProductTypeOptions(),
        fetchCostingMethodOptions(),
        fetchCategories({ page: 1, limit: 500 }),
        fetchBrands({ page: 1, limit: 500 }),
        fetchUnitOfMeasures({ page: 1, limit: 500 }),
        fetchBusinessPartners({ page: 1, limit: 500 }),
        fetchWarehouseOptions(),
        fetchTaxes({ page: 1, limit: 500 }),
        fetchAttributes({ page: 1, limit: 500 }),
      ]);

      if (cancelled) return;

      setSelectOptions({
        productTypes: productTypesResult.status === "fulfilled" ? productTypesResult.value : [],
        costingMethods: costingMethodsResult.status === "fulfilled" ? costingMethodsResult.value : [],
        categories:
          categoriesResult.status === "fulfilled"
            ? categoriesResult.value.data.map((item) => toOption(item.id, item.name, item.parent))
            : [],
        brands:
          brandsResult.status === "fulfilled"
            ? brandsResult.value.data.map((item) => toOption(item.id, item.name, item.code))
            : [],
        uoms:
          uomsResult.status === "fulfilled"
            ? uomsResult.value.data.map((item) => toOption(item.id, item.name || item.code, item.code))
            : [],
        suppliers:
          suppliersResult.status === "fulfilled"
            ? suppliersResult.value.data.map((item) => toOption(item.id, item.name || item.code, item.role ?? item.partnerType))
            : [],
        warehouses: warehousesResult.status === "fulfilled" ? warehousesResult.value : [],
        taxes:
          taxesResult.status === "fulfilled"
            ? taxesResult.value.data.map((item) => toOption(item.id, `${item.name}${item.rate ? ` (${item.rate}%)` : ""}`, item.rate))
            : [],
        attributes:
          attributesResult.status === "fulfilled"
            ? attributesResult.value.data.map((item) => toOption(item.id, item.name))
            : [],
      });
    }

    loadSelectOptions().catch((error) => {
      console.error("Failed to load product dropdown data:", error);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadProduct() {
      if (!id || (!isEditMode && !isViewMode)) {
        setFormData(emptyProductFormData);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setErrorMessage("");
        const record = await getProductById(id);

        if (!cancelled) {
          setFormData(record);
        }
      } catch (error) {
        console.error("Failed to load product:", error);

        if (!cancelled) {
          setErrorMessage(error instanceof Error ? error.message : "Failed to load product.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadProduct();

    return () => {
      cancelled = true;
    };
  }, [id, isEditMode, isViewMode]);

  const formSections = useMemo(() => buildFormSections(selectOptions), [selectOptions]);

  const updateForm = <K extends keyof ProductFormData>(key: K, value: ProductFormData[K]) => {
    setFormData((previous) => ({ ...previous, [key]: value }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (isViewMode) {
      router.back();
      return;
    }

    try {
      setSaving(true);
      setErrorMessage("");

      const payload = buildProductPayload(formData);

      if (isEditMode && id) {
        await updateProduct(id, payload);
      } else {
        await createProduct(payload);
      }

      router.push("/inventory/product");
      router.refresh();
    } catch (error) {
      console.error(isEditMode ? "Failed to update product:" : "Failed to create product:", error);
      setErrorMessage(error instanceof Error ? error.message : isEditMode ? "Failed to update product." : "Failed to create product.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white p-10 font-sans">
        <div className="py-5">
          <div className="z-50 h-1 w-full overflow-hidden bg-gray-200">
            <div className="h-full animate-linear-loading bg-blue-100" />
          </div>
          <div className="animate-pulse py-20 text-center text-sm text-slate-400">
            Loading product...
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="min-h-screen bg-white px-10 pb-36 font-sans">
      <div className="sticky left-0 right-0 top-0 z-10 mx-auto flex items-center justify-between bg-white py-10">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">{pageTitle}</h1>
          <p className="text-xs font-medium text-slate-500">Inventory Management · Product</p>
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
              disabled={saving}
              className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-70"
            >
              <Save size={16} />
              {saving ? "Saving..." : isEditMode ? "Update now" : "Save now"}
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
          {formSections.map((section) => (
            <InventoryFormSection
              key={section.title}
              title={section.title}
              description={section.description}
              fields={section.fields}
              formData={formData}
              disabled={isViewMode || saving}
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
              disabled={isViewMode || saving}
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
            required={field.required}
            value={String(value ?? "")}
            onChange={(event) => onChange(event.target.value)}
            className={`${inputClasses} appearance-none pr-10`}
          >
            <option value="">Select {field.label}</option>
            {field.options?.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}{option.meta ? ` · ${option.meta}` : ""}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
        </div>
      ) : field.type === "textarea" ? (
        <textarea
          disabled={disabled}
          required={field.required}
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
          required={field.required}
          value={String(value ?? "")}
          onChange={(event) => onChange(event.target.value)}
          placeholder={field.placeholder ?? `Enter ${field.label.toLowerCase()}`}
          className={inputClasses}
        />
      )}
    </div>
  );
}
