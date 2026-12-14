"use client";
import SearchableSelect from "@/components/ui/SearchableSelect";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Package, Save, Trash2, Undo2, Plus } from "lucide-react";
import type { StockTransferFormData, InventoryFieldConfig, InventorySelectOption, StockTransferDetailFormData } from "@/types/inventory/inventory";
import { emptyStockTransferFormData, inventorySelectOptions, createStockTransferDetail } from "@/services/inventory/inventory-service";
import { buildStockTransferPayload, completeStockTransfer, createStockTransfer, fetchStockBalance, getStockTransferById, updateStockTransfer } from "@/services/inventory/stock-transfer-service";
import { fetchProductOptions } from "@/services/inventory/product-service";
import { fetchWarehouseOptions } from "@/services/inventory/warehouse-service";
import { fetchLocationOptions } from "@/services/organizations/location-service";

type ManageMode = "create" | "edit" | "view";

type StockTransferFormProps = {
  mode?: ManageMode;
  id?: string | null;
};


export default function StockTransferForm({ mode = "create", id = null }: StockTransferFormProps) {
  const router = useRouter();

  const [formData, setFormData] = useState<StockTransferFormData>(emptyStockTransferFormData);
  const [loading, setLoading] = useState(mode === "edit" || mode === "view");
  const isLockedNonDraft =
    mode === "edit" &&
    !loading &&
    Boolean(formData.status) &&
    String(formData.status).toUpperCase() !== "DRAFT";
  const isViewMode = mode === "view" || isLockedNonDraft;
  const isEditMode = mode === "edit" && !isLockedNonDraft;
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [selectOptions, setSelectOptions] = useState({
    warehouses: [] as InventorySelectOption[],
    products: [] as InventorySelectOption[],
    locations: [] as InventorySelectOption[],
  });


  useEffect(() => {
    let cancelled = false;

    async function loadSelectOptions() {
      const [warehouses, products, locations] = await Promise.allSettled([
        fetchWarehouseOptions(),
        fetchProductOptions(),
        fetchLocationOptions(),
      ]);

      if (cancelled) return;

      setSelectOptions((previous) => ({
        warehouses: warehouses.status === "fulfilled" ? warehouses.value : previous.warehouses,
        products: products.status === "fulfilled" ? products.value : previous.products,
        locations: locations.status === "fulfilled" ? locations.value : previous.locations,
      }));
    }

    loadSelectOptions().catch((error) => {
      console.error("Failed to load stock transfer dropdown options:", error);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadStockTransfer() {
      if (!id || (mode !== "edit" && mode !== "view")) {
        setFormData(emptyStockTransferFormData);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setErrorMessage("");
        const record = await getStockTransferById(id);

        if (!cancelled) {
          setFormData(record);
        }
      } catch (error) {
        console.error("Failed to load stock transfer:", error);

        if (!cancelled) {
          setErrorMessage(error instanceof Error ? error.message : "Failed to load stock transfer.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadStockTransfer();

    return () => {
      cancelled = true;
    };
  }, [id, mode]);

  const pageTitle = useMemo(() => {
    if (isViewMode) return "View Stock Transfer";
    if (isEditMode) return "Edit Stock Transfer";
    return "Create New Stock Transfer";
  }, [isEditMode, isViewMode]);

  const totalQuantity = useMemo(() => {
    return (formData.details || []).reduce((sum, d) => sum + Number(d.quantity || 0), 0);
  }, [formData.details]);

  const formSections = useMemo<Array<{ title: string; description?: string; fields: InventoryFieldConfig[]; }>>(() => [
    {
      title: "Transfer Header",
      description: "Create stock transfer header information.",
      fields: [
        { key: "transferNo", label: "Transfer No", type: "text", placeholder: "Auto-generated (ST-0000000001)" },
        { key: "transferDate", label: "Transfer Date", type: "date" },
        { key: "sourceWarehouse", label: "Source Warehouse", type: "select", searchable: true, options: selectOptions.warehouses },
        { key: "destinationWarehouse", label: "Destination Warehouse", type: "select", searchable: true, options: selectOptions.warehouses },
      ],
    },
  ], [selectOptions.warehouses]);

  const isSourceBinManaged = useMemo(
    () => Boolean(selectOptions.warehouses.find((w) => String(w.value) === String(formData.sourceWarehouse))?.binManaged),
    [selectOptions.warehouses, formData.sourceWarehouse],
  );
  const isDestBinManaged = useMemo(
    () => Boolean(selectOptions.warehouses.find((w) => String(w.value) === String(formData.destinationWarehouse))?.binManaged),
    [selectOptions.warehouses, formData.destinationWarehouse],
  );
  const sourceLocationOptions = useMemo(() => {
    if (!formData.sourceWarehouse) return selectOptions.locations;
    return selectOptions.locations.filter(
      (loc) => !loc.warehouseId || String(loc.warehouseId) === String(formData.sourceWarehouse),
    );
  }, [selectOptions.locations, formData.sourceWarehouse]);
  const destinationLocationOptions = useMemo(() => {
    if (!formData.destinationWarehouse) return selectOptions.locations;
    return selectOptions.locations.filter(
      (loc) => !loc.warehouseId || String(loc.warehouseId) === String(formData.destinationWarehouse),
    );
  }, [selectOptions.locations, formData.destinationWarehouse]);

  const updateForm = <K extends keyof StockTransferFormData>(key: K, value: StockTransferFormData[K]) => {
    setFormData((previous) => {
      if (key === "sourceWarehouse" && String(previous.sourceWarehouse) !== String(value)) {
        return {
          ...previous,
          sourceWarehouse: String(value),
          details: previous.details.map((d) => ({ ...d, sourceLocation: "" })),
        };
      }
      if (key === "destinationWarehouse" && String(previous.destinationWarehouse) !== String(value)) {
        return {
          ...previous,
          destinationWarehouse: String(value),
          details: previous.details.map((d) => ({ ...d, destinationLocation: "" })),
        };
      }
      return { ...previous, [key]: value };
    });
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

      for (const [idx, detail] of formData.details.entries()) {
        if (isSourceBinManaged && !String(detail.sourceLocation || "").trim()) {
          throw new Error(`Transfer Line ${idx + 1}: Source Bin / Location is required because the source warehouse is bin-managed.`);
        }
        if (isDestBinManaged && !String(detail.destinationLocation || "").trim()) {
          throw new Error(`Transfer Line ${idx + 1}: Destination Bin / Location is required because the destination warehouse is bin-managed.`);
        }
      }

      const payload = buildStockTransferPayload(formData);
      if (isEditMode && id) {
        await updateStockTransfer(id, payload);
      } else {
        await createStockTransfer(payload);
      }

      router.push("/inventory/stocktransferpage");
      router.refresh();
    } catch (error) {
      console.error(isEditMode ? "Failed to update stock transfer:" : "Failed to create stock transfer:", error);
      setErrorMessage(error instanceof Error ? error.message : isEditMode ? "Failed to update stock transfer." : "Failed to create stock transfer.");
    } finally {
      setSaving(false);
    }
  };

  const handleComplete = async () => {
    if (!id) {
      setErrorMessage("Stock transfer ID is required to complete the transfer.");
      return;
    }

    try {
      setSaving(true);
      setErrorMessage("");

      await completeStockTransfer(id);

      router.push("/inventory/stocktransferpage");
      router.refresh();
    } catch (error) {
      console.error("Failed to complete stock transfer:", error);
      setErrorMessage(error instanceof Error ? error.message : "Failed to complete stock transfer.");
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
            Loading stock transfer...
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
          <p className="text-xs font-medium text-slate-500">Create stock transfer header and dynamic detail lines.</p>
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
              disabled={saving} className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-70 hover:cursor-pointer"
            >
              <Save size={16} />
              {saving ? "Saving..." : isEditMode ? "Update" : "Save now"}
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

          <StockTransferDetailsSection
            details={formData.details}
            disabled={isViewMode || saving}
            warehouseId={formData.sourceWarehouse}
            productOptions={selectOptions.products}
            sourceLocationOptions={sourceLocationOptions}
            destinationLocationOptions={destinationLocationOptions}
            isSourceBinManaged={isSourceBinManaged}
            isDestBinManaged={isDestBinManaged}
            onChange={(details) => updateForm("details", details)}
          />
        </div>

        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
            <div className="mb-6 flex items-center gap-2">
              <Package size={18} className="text-accent-blue" />
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Record Setup</h3>
            </div>

            <div className="space-y-4">
              <SummaryItem label="Current Status">
                <div className="flex items-center justify-between">
                  <span
                    className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold uppercase ${
                      formData.status === "COMPLETED"
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        : formData.status === "CANCELLED"
                          ? "bg-rose-50 text-rose-700 border border-rose-200"
                          : "bg-amber-50 text-amber-700 border border-amber-200"
                    }`}
                  >
                    {inventorySelectOptions.transferStatus.find((o) => o.value === (formData.status || "DRAFT"))?.label || formData.status || "Draft"}
                  </span>
                  {!isViewMode && (
                    <select
                      value={formData.status || "DRAFT"}
                      disabled={saving}
                      onChange={(e) => updateForm("status", e.target.value)}
                      className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-700 outline-none transition-all focus:border-accent-blue hover:cursor-pointer"
                    >
                      {inventorySelectOptions.transferStatus.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </SummaryItem>

              <SummaryItem
                label="Transfer No"
                value={formData.transferNo || (id ? `ST-${id}` : "Auto-generated on save")}
              />

              <SummaryItem
                label="Source Warehouse"
                value={
                  selectOptions.warehouses.find((w) => String(w.value) === String(formData.sourceWarehouse))?.label ||
                  (formData.sourceWarehouse ? `Warehouse #${formData.sourceWarehouse}` : "Not selected")
                }
              />

              <SummaryItem
                label="Destination Warehouse"
                value={
                  selectOptions.warehouses.find((w) => String(w.value) === String(formData.destinationWarehouse))?.label ||
                  (formData.destinationWarehouse ? `Warehouse #${formData.destinationWarehouse}` : "Not selected")
                }
              />

              <SummaryItem
                label="Total Line Items"
                value={`${formData.details?.length || 0} ${formData.details?.length === 1 ? "Item" : "Items"}`}
              />

              <SummaryItem
                label="Total Quantity"
                value={totalQuantity.toLocaleString()}
              />

              {id && formData.status !== "COMPLETED" && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleComplete}
                  className="mt-2 w-full rounded-xl bg-accent-blue px-4 py-2.5 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-70 hover:cursor-pointer"
                >
                  {saving ? "Processing..." : "Complete Transfer"}
                </button>
              )}

              {id && formData.status === "COMPLETED" && (
                <div className="rounded-xl border border-emerald-100 bg-emerald-50/70 p-3 text-center text-xs font-bold text-emerald-700">
                  ✓ Transfer Completed
                </div>
              )}

              {!id && (
                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4 text-xs text-slate-500">
                  <p className="font-bold text-slate-700 mb-1">Stock Transfer Setup</p>
                  <p className="leading-relaxed">
                    Specify the source and destination warehouses, then add items with source/destination storage locations. Save as Draft to stage the transfer.
                  </p>
                </div>
              )}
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
      <label className="mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500">
        {field.label}
      </label>

      {field.type === "select" ? (
        <div className="relative">
          {field.searchable ? (
            <SearchableSelect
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
            </SearchableSelect>
          ) : (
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
          )}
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

function StockTransferDetailsSection({
  details,
  disabled,
  warehouseId,
  productOptions,
  sourceLocationOptions,
  destinationLocationOptions,
  isSourceBinManaged,
  isDestBinManaged,
  onChange,
}: {
  details: StockTransferDetailFormData[];
  disabled: boolean;
  warehouseId?: string | number;
  productOptions: InventorySelectOption[];
  sourceLocationOptions: InventorySelectOption[];
  destinationLocationOptions: InventorySelectOption[];
  isSourceBinManaged: boolean;
  isDestBinManaged: boolean;
  onChange: (details: StockTransferDetailFormData[]) => void;
}) {
  const addDetail = () => onChange([...details, createStockTransferDetail(Date.now())]);

  const updateDetail = (index: number, patch: Partial<StockTransferDetailFormData>) => {
    onChange(
      details.map((detail, current) => {
        if (current !== index) return detail;
        const updated = { ...detail, ...patch };

        // Auto calculate lineTotal if quantity or unitCost changed
        if ("quantity" in patch || "unitCost" in patch) {
          const qty = Number(updated.quantity || 0);
          const cost = Number(updated.unitCost || 0);
          updated.lineTotal = (qty * cost).toFixed(2);
        }

        return updated;
      })
    );
  };

  const handleProductChange = async (index: number, productId: string) => {
    updateDetail(index, { product: productId });

    if (productId && warehouseId) {
      try {
        const balance = await fetchStockBalance(productId, warehouseId);
        if (balance && balance.averageCost !== undefined && balance.averageCost !== null) {
          const unitCostStr = String(balance.averageCost);
          const currentDetail = details[index];
          const qty = Number(currentDetail?.quantity || 0);
          const cost = Number(balance.averageCost || 0);
          const lineTotal = (qty * cost).toFixed(2);
          updateDetail(index, {
            product: productId,
            unitCost: unitCostStr,
            lineTotal,
          });
        }
      } catch (err) {
        console.warn("Failed to auto-fetch unit cost for transfer product", err);
      }
    }
  };

  const removeDetail = (index: number) => {
    onChange(details.filter((_, current) => current !== index));
  };

  return (
    <DynamicCard title="Transfer Details" onAdd={disabled ? undefined : addDetail}>
      {details.map((detail, index) => (
        <div key={detail.id} className="rounded-2xl border border-slate-100 bg-slate-50/40 p-5">
          <div className="mb-5 flex items-center justify-between">
            <h4 className="text-xs font-black uppercase tracking-tight text-slate-700">
              Transfer Line {index + 1}
            </h4>
            {!disabled && (
              <button
                type="button"
                onClick={() => removeDetail(index)}
                aria-label={`Delete transfer line ${index + 1}`}
                title="Delete transfer line"
                className="erp-delete-icon-button"
              >
                <Trash2 size={16} />
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <SmallSelect
              label="Product"
              value={detail.product}
              options={productOptions}
              disabled={disabled}
              onChange={(value) => handleProductChange(index, value)}
            />
            <SmallSelect
              label={isSourceBinManaged ? "Source Bin / Location *" : "Source Bin / Location"}
              value={detail.sourceLocation}
              options={sourceLocationOptions}
              disabled={disabled}
              onChange={(value) => updateDetail(index, { sourceLocation: value })}
            />
            <SmallSelect
              label={isDestBinManaged ? "Destination Bin / Location *" : "Destination Bin / Location"}
              value={detail.destinationLocation}
              options={destinationLocationOptions}
              disabled={disabled}
              onChange={(value) => updateDetail(index, { destinationLocation: value })}
            />
            <SmallInput
              label="Quantity"
              value={detail.quantity}
              disabled={disabled}
              onChange={(value) => updateDetail(index, { quantity: value })}
            />
            <SmallInput
              label="Unit Cost"
              value={detail.unitCost}
              disabled={disabled}
              onChange={(value) => updateDetail(index, { unitCost: value })}
            />
            <SmallInput
              label="Line Total"
              value={detail.lineTotal}
              disabled={disabled}
              onChange={(value) => updateDetail(index, { lineTotal: value })}
            />
          </div>
        </div>
      ))}
    </DynamicCard>
  );
}

function DynamicCard({
  title,
  onAdd,
  children,
}: {
  title: string;
  onAdd?: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
      <div className="mb-6 flex items-center justify-between border-b border-slate-50 pb-4">
        <div className="flex items-center gap-2">
          <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
            <Package size={18} />
          </div>
          <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">{title}</h3>
        </div>
        {onAdd && (
          <button type="button" onClick={onAdd} className="flex items-center gap-2 rounded-lg bg-accent-blue px-4 py-2 text-xs font-bold uppercase text-white hover:bg-blue-700 hover:cursor-pointer">
            <Plus size={15} /> Add Line
          </button>
        )}
      </div>
      <div className="space-y-4">{children}</div>
    </div>
  );
}

function SmallInput({ label, value, disabled, onChange }: { label: string; value: string; disabled: boolean; onChange: (value: string) => void; }) {
  return (
    <div>
      <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500">{label}</label>
      <input disabled={disabled} value={value} onChange={(event) => onChange(event.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-accent-blue disabled:bg-slate-50" />
    </div>
  );
}

function SmallSelect({
  label,
  value,
  options,
  disabled,
  onChange,
}: {
  label: string;
  value: string;
  options: InventorySelectOption[];
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500">{label}</label>
      <SearchableSelect disabled={disabled} value={value} onChange={(event) => onChange(event.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-accent-blue disabled:bg-slate-50">
        <option value="">Select {label}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </SearchableSelect>
    </div>
  );
}

function SummaryItem({
  label,
  value,
  children,
}: {
  label: string;
  value?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-3.5">
      <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">{label}</p>
      {children ? (
        <div className="mt-1">{children}</div>
      ) : (
        <p className="mt-1 text-sm font-bold text-slate-800">{value}</p>
      )}
    </div>
  );
}


