"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, ChevronDown, Package, Save, Undo2, Plus } from "lucide-react";
import type { StockTransferFormData, InventoryFieldConfig, StockTransferDetailFormData } from "@/types/inventory/inventory";
import { findStockTransferFormData, emptyStockTransferFormData, inventorySelectOptions, createStockTransferDetail } from "@/services/inventory/inventory-service";

type ManageMode = "create" | "edit" | "view";

type StockTransferFormProps = {
  mode?: ManageMode;
  id?: string | null;
};

const formSections: Array<{ title: string; description?: string; fields: InventoryFieldConfig[] }> = [
  {
    title: "Transfer Header", description: "Create stock transfer header information.", fields: [
      { key: "transferNo", label: "Transfer No", type: "text", required: true },
      { key: "transferDate", label: "Transfer Date", type: "date" },
      { key: "sourceWarehouse", label: "Source Warehouse", type: "select", options: inventorySelectOptions.warehouses },
      { key: "destinationWarehouse", label: "Destination Warehouse", type: "select", options: inventorySelectOptions.warehouses },
      { key: "status", label: "Status", type: "select", options: inventorySelectOptions.transferStatus }
    ]
  }
];

export default function StockTransferForm({ mode = "create", id = null }: StockTransferFormProps) {
  const router = useRouter();

  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";
  const [formData, setFormData] = useState<StockTransferFormData>(emptyStockTransferFormData);

  useEffect(() => {
    if (mode === "create") {
      setFormData(emptyStockTransferFormData);
      return;
    }

    setFormData(findStockTransferFormData(id));
  }, [id, mode]);

  const pageTitle = useMemo(() => {
    if (isViewMode) return "View Stock Transfer";
    if (isEditMode) return "Edit Stock Transfer";
    return "Create New Stock Transfer";
  }, [isEditMode, isViewMode]);

  const updateForm = <K extends keyof StockTransferFormData>(key: K, value: StockTransferFormData[K]) => {
    setFormData((previous) => ({ ...previous, [key]: value }));
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    if (isViewMode) {
      router.back();
      return;
    }

    console.log(isEditMode ? "Updating inventory record:" : "Creating inventory record:", { id, ...formData });
    router.push("/inventory/stocktransferpage");
  };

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

          <StockTransferDetailsSection
            details={formData.details}
            disabled={isViewMode}
            onChange={(details) => updateForm("details", details)}
          />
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

function StockTransferDetailsSection({
  details,
  disabled,
  onChange,
}: {
  details: StockTransferDetailFormData[];
  disabled: boolean;
  onChange: (details: StockTransferDetailFormData[]) => void;
}) {
  const addDetail = () => onChange([...details, createStockTransferDetail(Date.now())]);
  const updateDetail = (index: number, patch: Partial<StockTransferDetailFormData>) => {
    onChange(details.map((detail, current) => (current === index ? { ...detail, ...patch } : detail)));
  };

  return (
    <DynamicCard title="Transfer Details" onAdd={disabled ? undefined : addDetail}>
      {details.map((detail, index) => (
        <div key={detail.id} className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-100 bg-slate-50/40 p-5 md:grid-cols-3">
          <SmallSelect
            label="Product"
            value={detail.product}
            options={inventorySelectOptions.products}
            disabled={disabled} onChange={(value) => updateDetail(index, { product: value })}
          />
          <SmallSelect
            label="Source Location"
            value={detail.sourceLocation}
            options={inventorySelectOptions.locations}
            disabled={disabled} onChange={(value) => updateDetail(index, { sourceLocation: value })}
          />
          <SmallSelect
            label="Destination Location"
            value={detail.destinationLocation}
            options={inventorySelectOptions.locations}
            disabled={disabled} onChange={(value) => updateDetail(index, { destinationLocation: value })}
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
            onChange={(value) => updateDetail(index, { unitCost: value })} />
          <SmallInput
            label="Line Total"
            value={detail.lineTotal}
            disabled={disabled}
            onChange={(value) => updateDetail(index, { lineTotal: value })} />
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
          <button type="button" onClick={onAdd} className="flex items-center gap-2 rounded-lg bg-accent-blue px-4 py-2 text-xs font-bold uppercase text-white hover:bg-blue-700">
            <Plus size={15} /> Add Line
          </button>
        )}
      </div>
      <div className="space-y-4">{children}</div>
    </div>
  );
}

function SmallInput({ label, value, disabled, onChange }: { label: string; value: string; disabled: boolean; onChange: (value: string) => void }) {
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
  options: { value: string; label: string }[];
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500">{label}</label>
      <select disabled={disabled} value={value} onChange={(event) => onChange(event.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-accent-blue disabled:bg-slate-50">
        <option value="">Select {label}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </select>
    </div>
  );
}

