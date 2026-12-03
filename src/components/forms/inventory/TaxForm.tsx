"use client";
import SearchableSelect from "@/components/ui/SearchableSelect";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Package, Save, Undo2 } from "lucide-react";
import type { InventoryFieldConfig } from "@/types/inventory/inventory";
import type { TaxFormData } from "@/types/inventory/tax";
import { buildTaxPayload, createTax, emptyTaxFormData, getTaxById, updateTax } from "@/services/inventory/tax-service";

type ManageMode = "create" | "edit" | "view";

type TaxFormProps = {
  mode?: ManageMode;
  id?: string | null;
};

const formSections: Array<{ title: string; description?: string; fields: InventoryFieldConfig[]; }> = [
  {
    title: "Tax Configuration",
    description: "Configure statutory tax type, rate percentage, and SRO reference under Bangladesh law.",
    fields: [
      { key: "code", label: "Tax Code", type: "text", placeholder: "e.g. VAT-15, TDS-89", colSpan: "half" },
      {
        key: "taxType",
        label: "Tax Category",
        type: "select",
        required: true,
        colSpan: "half",
        options: [
          { value: "VAT", label: "VAT (Value Added Tax / মূসক)" },
          { value: "VDS", label: "VDS (VAT Deducted at Source / উৎসে মূসক)" },
          { value: "TDS", label: "TDS (Tax Deducted at Source / উৎসে আয়কর)" },
          { value: "TCS", label: "TCS (Tax Collected at Source / সংগৃহীত কর)" },
        ],
      },
      { key: "name", label: "Tax Name", type: "text", required: true, placeholder: "e.g. Standard VAT 15%", colSpan: "half" },
      { key: "rate", label: "Rate (%)", type: "number", required: true, placeholder: "15.00", colSpan: "half" },
      { key: "sroReference", label: "SRO / Statutory Reference", type: "text", placeholder: "e.g. Finance Act 2024 / SRO 149", colSpan: "half" },
    ],
  },
  {
    title: "Validity Period & Notes",
    description: "Define the effective date range so the ERP automatically applies the active statutory rate based on transaction dates.",
    fields: [
      { key: "validFrom", label: "Valid From (Start Date)", type: "date", colSpan: "half" },
      { key: "validTo", label: "Valid To (Expiry Date)", type: "date", colSpan: "half" },
      { key: "description", label: "Description / Legal Note", type: "textarea", colSpan: "full" },
    ],
  },
];

export default function TaxForm({ mode = "create", id = null }: TaxFormProps) {
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";

  const pageTitle = useMemo(() => {
    if (isViewMode) return "View Tax";
    if (isEditMode) return "Edit Tax";
    return "Create New Tax";
  }, [isEditMode, isViewMode]);

  return (
    <TaxManageForm
      key={`${mode}:${id ?? "new"}`}
      id={id}
      pageTitle={pageTitle}
      isViewMode={isViewMode}
      isEditMode={isEditMode}
    />
  );
}

function TaxManageForm({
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
  const [formData, setFormData] = useState<TaxFormData>(emptyTaxFormData);
  const [loading, setLoading] = useState(isEditMode || isViewMode);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadTax() {
      if (!id || (!isEditMode && !isViewMode)) {
        setFormData(emptyTaxFormData);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setErrorMessage("");
        const record = await getTaxById(id);

        if (!cancelled) {
          setFormData(record);
        }
      } catch (error) {
        console.error("Failed to load tax:", error);

        if (!cancelled) {
          setErrorMessage(error instanceof Error ? error.message : "Failed to load tax.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadTax();

    return () => {
      cancelled = true;
    };
  }, [id, isEditMode, isViewMode]);

  const updateForm = <K extends keyof TaxFormData>(key: K, value: TaxFormData[K]) => {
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

      const payload = buildTaxPayload(formData);

      if (isEditMode && id) {
        await updateTax(id, payload);
      } else {
        await createTax(payload);
      }

      router.push("/inventory/tax");
      router.refresh();
    } catch (error) {
      console.error(isEditMode ? "Failed to update tax:" : "Failed to create tax:", error);
      setErrorMessage(error instanceof Error ? error.message : isEditMode ? "Failed to update tax." : "Failed to create tax.");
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
            Loading tax...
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
          <p className="text-xs font-medium text-slate-500">Inventory Management · Tax</p>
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
              className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-70 hover:Ccursor-pointer"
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
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
            <div className="mb-3 flex items-center gap-2">
              <Package size={18} className="text-accent-blue" />
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Tax Setup</h3>
            </div>
            <p className="text-xs leading-relaxed text-slate-500">
              Tax rates are used for purchase, inventory, and sales calculations where applicable.
            </p>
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
  const inputClasses = "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";
  const wrapperClass = field.colSpan === "full" ? "md:col-span-2" : "";

  return (
    <div className={wrapperClass}>
      <label className="mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500">{field.label}</label>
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
                <option key={option.value || option.label} value={option.value}>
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
                <option key={option.value || option.label} value={option.value}>
                  {option.label}{option.meta ? ` · ${option.meta}` : ""}
                </option>
              ))}
            </select>
          )}
          <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
        </div>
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
