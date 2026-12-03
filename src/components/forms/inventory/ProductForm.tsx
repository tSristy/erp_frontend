"use client";
import SearchableSelect from "@/components/ui/SearchableSelect";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Package, Save, Undo2, Plus, Trash2 } from "lucide-react";
import type { InventoryFieldConfig, InventorySelectOption } from "@/types/inventory/inventory";
import type { ProductFormData } from "@/types/inventory/product";
import { fetchAttributes } from "@/services/inventory/attribute-service";
import { fetchAccounts } from "@/services/finance/account-service";
import { fetchBrands } from "@/services/inventory/brand-service";
import { fetchBusinessPartners } from "@/services/inventory/business-partner-service";
import { fetchCategories } from "@/services/inventory/category-service";
import { fetchTaxes } from "@/services/inventory/tax-service";
import { fetchUnitOfMeasures } from "@/services/inventory/unit-of-measure-service"; import { buildProductPayload, createProduct, emptyProductFormData, fetchCostingMethodOptions, fetchProductTypeOptions, getProductById, updateProduct } from "@/services/inventory/product-service";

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
  taxes: InventorySelectOption[];
  attributes: InventorySelectOption[];
  products: InventorySelectOption[];
  accounts: InventorySelectOption[];
};

const emptySelectOptions: ProductSelectOptions = {
  productTypes: [],
  costingMethods: [],
  categories: [],
  brands: [],
  uoms: [],
  suppliers: [],
  taxes: [],
  attributes: [],
  products: [],
  accounts: [],
};

const priceTypeOptions: InventorySelectOption[] = [
  { value: "COST", label: "Cost" },
  { value: "RETAIL", label: "Retail" },
  { value: "WHOLESALE", label: "Wholesale" },
];

function toOption(value: string | number, label: string, meta?: string | number): InventorySelectOption {
  return { value: String(value), label, meta: meta === undefined ? undefined : String(meta) };
}

const sidebarControlGroups: Array<{
  title: string;
  fields: Array<{ key: keyof ProductFormData; label: string; }>;
}> = [
    {
      title: "Status Controls",
      fields: [{ key: "active", label: "Active" }],
    },
    {
      title: "Tracking Controls",
      fields: [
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
  const [activeTab, setActiveTab] = useState("general");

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
        taxesResult,
        attributesResult,
        accountsResult,
      ] = await Promise.allSettled([
        fetchProductTypeOptions(),
        fetchCostingMethodOptions(),
        fetchCategories({ page: 1, limit: 500 }),
        fetchBrands({ page: 1, limit: 500 }),
        fetchUnitOfMeasures({ page: 1, limit: 500 }),
        fetchBusinessPartners({ page: 1, limit: 500 }),
        fetchTaxes({ page: 1, limit: 500 }),
        fetchAttributes({ page: 1, limit: 500 }),
        fetchAccounts({ page: 1, limit: 500 }),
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
        taxes:
          taxesResult.status === "fulfilled"
            ? taxesResult.value.data.map((item) => toOption(item.id, `${item.name}${item.rate ? ` (${item.rate}%)` : ""}`, item.rate))
            : [],
        attributes:
          attributesResult.status === "fulfilled"
            ? attributesResult.value.data.map((item: any) => toOption(item.id, item.name))
            : [],
        accounts:
          accountsResult.status === "fulfilled"
            ? accountsResult.value.data.map((item: any) => toOption(item.id, item.name, item.code))
            : [],
        products: [], // Loaded if needed
      });
    }

    loadSelectOptions().catch(console.error);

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

  const updateForm = <K extends keyof ProductFormData>(key: K, value: ProductFormData[K]) => {
    setFormData((previous) => ({ ...previous, [key]: value }));
  };

  const updateList = <K extends keyof ProductFormData>(key: K, list: ProductFormData[K]) => {
    setFormData((previous) => ({ ...previous, [key]: list }));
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
      console.error("Save error:", error);
      setErrorMessage(error instanceof Error ? error.message : "Failed to save product.");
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
        </div>
      </div>
    );
  }

  const tabs = [
    { id: "general", label: "General" },
    { id: "prices", label: "Prices" },
    { id: "suppliers", label: "Suppliers" },
    { id: "taxes", label: "Taxes" },
    { id: "images", label: "Images" },
    { id: "attributes", label: "Attributes" },
    { id: "variants", label: "Variants" },
    { id: "uoms", label: "UOM Conversions" },
  ];

  if (formData.productType === "BUNDLE") {
    tabs.push({ id: "bundles", label: "Bundles" });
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
            className="flex items-center gap-2 rounded-lg px-5 py-2 text-xs font-bold uppercase text-slate-500 transition-all hover:bg-slate-50 hover:cursor-pointer"
          >
            <Undo2 size={16} />
            {isViewMode ? "Back" : "Discard"}
          </button>

          {!isViewMode && (
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-70 hover:cursor-pointer"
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
        <div className="space-y-6 lg:col-span-9">

          <div className="flex space-x-1 rounded-xl bg-blue-50 p-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex-shrink-0 rounded-lg px-4 py-2 text-sm font-semibold transition-all ${activeTab === tab.id
                  ? "bg-white text-accent-blue shadow-lg shadow-blue-100/50"
                  : "text-slate-500 hover:text-slate-700 hover:bg-white/50 hover:cursor-pointer"
                  }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
            {activeTab === "general" && (
              <GeneralTab formData={formData} onChange={updateForm} options={selectOptions} disabled={isViewMode || saving} />
            )}
            {activeTab === "prices" && (
              <DynamicList
                title="Product Prices"
                description="Manage cost, retail, and wholesale pricing with validity periods."
                items={formData.prices}
                emptyItem={{ priceType: "", currency: "BDT", price: "0", validFrom: "", validTo: "", isVatInclusive: false }}
                disabled={isViewMode || saving}
                onChange={(list: any) => updateList("prices", list)}
                renderRow={(item: any, updateItem: any) => (
                  <>
                    <InventoryField field={{ key: "priceType", label: "Price Type", type: "select", options: priceTypeOptions, required: true }} value={item.priceType} onChange={(v) => updateItem({ ...item, priceType: v as string })} disabled={isViewMode || saving} />
                    <InventoryField field={{ key: "currency", label: "Currency", type: "text", required: true }} value={item.currency} onChange={(v) => updateItem({ ...item, currency: v as string })} disabled={isViewMode || saving} />
                    <InventoryField field={{ key: "price", label: "Price", type: "number", required: true }} value={item.price} onChange={(v) => updateItem({ ...item, price: v as string })} disabled={isViewMode || saving} />
                    <InventoryField field={{ key: "isVatInclusive", label: "VAT Inclusive", type: "checkbox" }} value={Boolean(item.isVatInclusive)} onChange={(v) => updateItem({ ...item, isVatInclusive: Boolean(v) })} disabled={isViewMode || saving} />
                    <InventoryField field={{ key: "validFrom", label: "Valid From", type: "date" }} value={item.validFrom} onChange={(v) => updateItem({ ...item, validFrom: v as string })} disabled={isViewMode || saving} />
                    <InventoryField field={{ key: "validTo", label: "Valid To", type: "date" }} value={item.validTo} onChange={(v) => updateItem({ ...item, validTo: v as string })} disabled={isViewMode || saving} />
                  </>
                )}
              />
            )}
            {activeTab === "suppliers" && (
              <DynamicList
                title="Suppliers"
                description="Map this product to multiple suppliers with their SKUs and costs."
                items={formData.suppliers}
                emptyItem={{ supplier: "", supplierSku: "", costPrice: "0", leadTimeDays: "0" }}
                disabled={isViewMode || saving}
                onChange={(list: any) => updateList("suppliers", list)}
                renderRow={(item: any, updateItem: any) => (
                  <>
                    <InventoryField field={{ key: "supplier", label: "Supplier", type: "select", searchable: true, options: selectOptions.suppliers, required: true }} value={item.supplier} onChange={(v) => updateItem({ ...item, supplier: v as string })} disabled={isViewMode || saving} />
                    <InventoryField field={{ key: "supplierSku", label: "Supplier SKU", type: "text" }} value={item.supplierSku} onChange={(v) => updateItem({ ...item, supplierSku: v as string })} disabled={isViewMode || saving} />
                    <InventoryField field={{ key: "costPrice", label: "Cost Price", type: "number" }} value={item.costPrice} onChange={(v) => updateItem({ ...item, costPrice: v as string })} disabled={isViewMode || saving} />
                    <InventoryField field={{ key: "leadTimeDays", label: "Lead Time Days", type: "number" }} value={item.leadTimeDays} onChange={(v) => updateItem({ ...item, leadTimeDays: v as string })} disabled={isViewMode || saving} />
                  </>
                )}
              />
            )}
            {activeTab === "taxes" && (
              <DynamicList
                title="Taxes"
                description="Assign applicable taxes to this product."
                items={formData.taxes}
                emptyItem={{ tax: "" }}
                disabled={isViewMode || saving}
                onChange={(list: any) => updateList("taxes", list)}
                renderRow={(item: any, updateItem: any) => (
                  <InventoryField field={{ key: "tax", label: "Tax", type: "select", searchable: true, options: selectOptions.taxes, required: true, colSpan: "full" }} value={item.tax} onChange={(v) => updateItem({ ...item, tax: v as string })} disabled={isViewMode || saving} />
                )}
              />
            )}
            {activeTab === "images" && (
              <DynamicList
                title="Images"
                description="Add multiple images for the product."
                items={formData.images}
                emptyItem={{ imageUrl: "", isPrimary: false }}
                disabled={isViewMode || saving}
                onChange={(list: any) => updateList("images", list)}
                renderRow={(item: any, updateItem: any, idx: number, list: any) => (
                  <>
                    <InventoryField field={{ key: "imageUrl", label: "Image URL", type: "text", required: true }} value={item.imageUrl} onChange={(v) => updateItem({ ...item, imageUrl: v as string })} disabled={isViewMode || saving} />
                    <InventoryField field={{ key: "isPrimary", label: "Is Primary", type: "checkbox" }} value={item.isPrimary} onChange={(v) => {
                      if (v) list.forEach((i: any) => i.isPrimary = false); // only one primary
                      updateItem({ ...item, isPrimary: v as boolean });
                    }} disabled={isViewMode || saving} />
                  </>
                )}
              />
            )}
            {activeTab === "attributes" && (
              <DynamicList
                title="Attributes"
                description="Define specific attributes for this product."
                items={formData.attributes}
                emptyItem={{ attribute: "", value: "" }}
                disabled={isViewMode || saving}
                onChange={(list: any) => updateList("attributes", list)}
                renderRow={(item: any, updateItem: any) => (
                  <>
                    <InventoryField field={{ key: "attribute", label: "Attribute", type: "select", searchable: true, options: selectOptions.attributes, required: true }} value={item.attribute} onChange={(v) => updateItem({ ...item, attribute: v as string })} disabled={isViewMode || saving} />
                    <InventoryField field={{ key: "value", label: "Value", type: "text", required: true }} value={item.value} onChange={(v) => updateItem({ ...item, value: v as string })} disabled={isViewMode || saving} />
                  </>
                )}
              />
            )}
            {activeTab === "variants" && (
              <DynamicList
                title="Variants"
                description="Manually manage specific SKU variants of this product."
                items={formData.variants}
                emptyItem={{ sku: "", barcode: "", attributesJson: "{}", active: true }}
                disabled={isViewMode || saving}
                onChange={(list: any) => updateList("variants", list)}
                renderRow={(item: any, updateItem: any) => (
                  <>
                    <InventoryField field={{ key: "sku", label: "Variant SKU", type: "text", required: true }} value={item.sku} onChange={(v) => updateItem({ ...item, sku: v as string })} disabled={isViewMode || saving} />
                    <InventoryField field={{ key: "barcode", label: "Barcode", type: "text" }} value={item.barcode} onChange={(v) => updateItem({ ...item, barcode: v as string })} disabled={isViewMode || saving} />
                    <InventoryField field={{ key: "attributesJson", label: "Attributes (JSON)", type: "text" }} value={item.attributesJson} onChange={(v) => updateItem({ ...item, attributesJson: v as string })} disabled={isViewMode || saving} />
                    <InventoryField field={{ key: "active", label: "Active", type: "checkbox" }} value={item.active} onChange={(v) => updateItem({ ...item, active: v as boolean })} disabled={isViewMode || saving} />
                  </>
                )}
              />
            )}
            {activeTab === "uoms" && (
              <DynamicList
                title="UOM Conversions"
                description="Define conversions between base UOM and other units."
                items={formData.uomConversions}
                emptyItem={{ fromUom: "", toUom: "", conversionFactor: "1" }}
                disabled={isViewMode || saving}
                onChange={(list: any) => updateList("uomConversions", list)}
                renderRow={(item: any, updateItem: any) => (
                  <>
                    <InventoryField field={{ key: "fromUom", label: "From UOM", type: "select", searchable: true, options: selectOptions.uoms, required: true }} value={item.fromUom} onChange={(v) => updateItem({ ...item, fromUom: v as string })} disabled={isViewMode || saving} />
                    <InventoryField field={{ key: "toUom", label: "To UOM", type: "select", searchable: true, options: selectOptions.uoms, required: true }} value={item.toUom} onChange={(v) => updateItem({ ...item, toUom: v as string })} disabled={isViewMode || saving} />
                    <InventoryField field={{ key: "conversionFactor", label: "Factor", type: "number", required: true }} value={item.conversionFactor} onChange={(v) => updateItem({ ...item, conversionFactor: v as string })} disabled={isViewMode || saving} />
                  </>
                )}
              />
            )}
            {activeTab === "bundles" && (
              <DynamicList
                title="Bundles"
                description="Define the child products that make up this bundle."
                items={formData.bundles}
                emptyItem={{ childProduct: "", quantity: "1" }}
                disabled={isViewMode || saving}
                onChange={(list: any) => updateList("bundles", list)}
                renderRow={(item: any, updateItem: any) => (
                  <>
                    <InventoryField field={{ key: "childProduct", label: "Child Product ID", type: "text", required: true }} value={item.childProduct} onChange={(v) => updateItem({ ...item, childProduct: v as string })} disabled={isViewMode || saving} />
                    <InventoryField field={{ key: "quantity", label: "Quantity", type: "number", required: true }} value={item.quantity} onChange={(v) => updateItem({ ...item, quantity: v as string })} disabled={isViewMode || saving} />
                  </>
                )}
              />
            )}
          </div>

        </div>

        <div className="space-y-6 lg:col-span-3">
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

function GeneralTab({ formData, onChange, options, disabled }: any) {
  return (
    <div className="space-y-8">
      <div>
        <h3 className="mb-4 text-sm font-bold uppercase tracking-tight text-slate-800">Basic Profile</h3>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <InventoryField field={{ key: "sku", label: "SKU", type: "text" }} value={formData.sku} onChange={(v) => onChange("sku", v)} disabled={disabled} />
          <InventoryField field={{ key: "name", label: "Name", type: "text", required: true }} value={formData.name} onChange={(v) => onChange("name", v)} disabled={disabled} />
          <InventoryField field={{ key: "productType", label: "Product Type", type: "select", searchable: true, options: options.productTypes, required: true }} value={formData.productType} onChange={(v) => onChange("productType", v)} disabled={disabled} />
          <InventoryField field={{ key: "category", label: "Category", type: "select", searchable: true, options: options.categories }} value={formData.category} onChange={(v) => onChange("category", v)} disabled={disabled} />
          <InventoryField field={{ key: "brand", label: "Brand", type: "select", searchable: true, options: options.brands }} value={formData.brand} onChange={(v) => onChange("brand", v)} disabled={disabled} />
          <InventoryField field={{ key: "baseUom", label: "Base UOM", type: "select", searchable: true, options: options.uoms }} value={formData.baseUom} onChange={(v) => onChange("baseUom", v)} disabled={disabled} />
          <InventoryField field={{ key: "costingMethod", label: "Costing Method", type: "select", searchable: true, options: options.costingMethods }} value={formData.costingMethod} onChange={(v) => onChange("costingMethod", v)} disabled={disabled} />
        </div>
      </div>

      <div>
        <h3 className="mb-4 text-sm font-bold uppercase tracking-tight text-slate-800">Accounting Setup</h3>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <InventoryField field={{ key: "inventoryAccount", label: "Inventory Account", type: "select", searchable: true, options: options.accounts }} value={formData.inventoryAccount} onChange={(v) => onChange("inventoryAccount", v)} disabled={disabled} />
          <InventoryField field={{ key: "cogsAccount", label: "COGS Account", type: "select", searchable: true, options: options.accounts }} value={formData.cogsAccount} onChange={(v) => onChange("cogsAccount", v)} disabled={disabled} />
          <InventoryField field={{ key: "salesAccount", label: "Sales Account", type: "select", searchable: true, options: options.accounts }} value={formData.salesAccount} onChange={(v) => onChange("salesAccount", v)} disabled={disabled} />
        </div>
      </div>
    </div>
  );
}

function DynamicList<T>({ title, description, items, emptyItem, disabled, onChange, renderRow }: any) {
  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">{title}</h3>
          <p className="text-xs text-slate-500">{description}</p>
        </div>
        {!disabled && (
          <button
            type="button"
            onClick={() => onChange([...items, { ...emptyItem }])}
            className="flex items-center gap-1 rounded-lg bg-accent-blue px-3 py-1.5 text-xs font-semibold text-white transition-all hover:bg-blue-700 hover:cursor-pointer"
          >
            <Plus size={14} /> Add Row
          </button>
        )}
      </div>

      <div className="space-y-4">
        {items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 py-10 text-center text-sm text-slate-400">
            No {title.toLowerCase()} added yet.
          </div>
        ) : (
          items.map((item: T, idx: number) => (
            <div key={idx} className="rounded-xl border border-slate-100 bg-slate-50/50 p-4 transition-all focus-within:border-accent-blue/50 focus-within:bg-white hover:border-slate-200">
              {!disabled && (
                <div className="mb-3 flex justify-end">
                  <button
                    type="button"
                    onClick={() => onChange(items.filter((_: any, i: number) => i !== idx))}
                    aria-label={`Delete ${title} row ${idx + 1}`}
                    title="Delete row"
                    className="erp-delete-icon-button"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              )}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {renderRow(item, (updatedItem: T) => {
                  const newItems = [...items];
                  newItems[idx] = updatedItem;
                  onChange(newItems);
                }, idx, items)}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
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
  fields: Array<{ key: keyof ProductFormData; label: string; }>;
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
    "w-full rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";
  const wrapperClass = field.colSpan === "full" ? "md:col-span-full lg:col-span-full" : "";

  if (field.type === "checkbox") {
    return (
      <label className={`${wrapperClass} group flex h-full cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-2 transition-all hover:border-slate-300`}>
        <p className="text-xs font-bold uppercase tracking-tighter text-slate-700">{field.label}</p>
        <input
          type="checkbox"
          disabled={disabled}
          checked={Boolean(value)}
          onChange={(event) => onChange(event.target.checked)}
          className="h-4 w-4 rounded-md border-slate-300 accent-accent-blue disabled:cursor-not-allowed"
        />
      </label>
    );
  }

  return (
    <div className={wrapperClass}>
      <label className="mb-1.5 ml-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500">
        {field.label}
      </label>

      {field.type === "select" ? (
        <div className="relative">
          {field.searchable ? (
            <SearchableSelect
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
            </SearchableSelect>
          ) : (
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
          )}
          <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
        </div>
      ) : field.type === "textarea" ? (
        <textarea
          disabled={disabled}
          required={field.required}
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
