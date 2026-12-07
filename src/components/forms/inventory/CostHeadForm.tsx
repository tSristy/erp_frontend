"use client";
import SearchableSelect from "@/components/ui/SearchableSelect";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Package, Save, Undo2 } from "lucide-react";
import type { InventoryFieldConfig, InventorySelectOption } from "@/types/inventory/inventory";
import type { CostHeadFormData } from "@/types/inventory/cost-head";
import { buildCostHeadPayload, costHeadTypeOptions, createCostHead, emptyCostHeadFormData, getCostHeadById, updateCostHead } from "@/services/inventory/cost-head-service";
import { fetchAccounts } from "@/services/finance/account-service";
import { COST_BASIS_OPTIONS, COST_TREATMENT_OPTIONS } from "@/utils/purchase-costs";

type ManageMode = "create" | "edit" | "view";

type CostHeadFormProps = {
  mode?: ManageMode;
  id?: string | null;
};

export default function CostHeadForm({ mode = "create", id = null }: CostHeadFormProps) {
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";

  const pageTitle = useMemo(() => {
    if (isViewMode) return "View Cost Head";
    if (isEditMode) return "Edit Cost Head";
    return "Create New Cost Head";
  }, [isEditMode, isViewMode]);

  return (
    <CostHeadManageForm
      key={`${mode}:${id ?? "new"}`}
      id={id}
      pageTitle={pageTitle}
      isViewMode={isViewMode}
      isEditMode={isEditMode}
    />
  );
}

function CostHeadManageForm({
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
  const [formData, setFormData] = useState<CostHeadFormData>(emptyCostHeadFormData);
  const [accountOptions, setAccountOptions] = useState<InventorySelectOption[]>([]);
  const [loading, setLoading] = useState(isEditMode || isViewMode);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetchAccounts({ page: 1, limit: 500 })
      .then((res) => {
        if (cancelled) return;
        const opts: InventorySelectOption[] = (res.data || []).map((acc: any) => ({
          value: String(acc.id),
          label: `${acc.code ? `${acc.code} - ` : ""}${acc.name || acc.id}`,
          meta: acc.accountType || acc.type || "",
        }));
        setAccountOptions(opts);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const formSections = useMemo<Array<{ title: string; description?: string; fields: InventoryFieldConfig[]; }>>(() => [
    {
      title: "Cost Head Information",
      description: "Define cost heads and default GL accounting behavior for Purchase Orders & Invoices.",
      fields: [
        { key: "code", label: "Code", type: "text", required: true, colSpan: "half" },
        { key: "name", label: "Name", type: "text", required: true, colSpan: "half" },
        { key: "type", label: "Category", type: "select", options: costHeadTypeOptions, required: true, colSpan: "half" },
        { key: "accountId", label: "Default GL Account", type: "select", searchable: true, options: accountOptions, colSpan: "half" },
        { key: "defaultTreatment", label: "Default Accounting Treatment", type: "select", options: COST_TREATMENT_OPTIONS, required: true, colSpan: "half" },
        { key: "defaultCalculationBasis", label: "Default Calculation Basis", type: "select", options: COST_BASIS_OPTIONS, required: true, colSpan: "half" },
        { key: "defaultIncludedInInventoryCost", label: "Include in Inventory Cost by Default", type: "checkbox", colSpan: "half" },
        { key: "defaultPayableToVendor", label: "Payable to Vendor / Supplier by Default", type: "checkbox", colSpan: "half" },
      ],
    },
  ], [accountOptions]);

  useEffect(() => {
    let cancelled = false;

    async function loadCostHead() {
      if (!id || (!isEditMode && !isViewMode)) {
        setFormData(emptyCostHeadFormData);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setErrorMessage("");
        const record = await getCostHeadById(id);

        if (!cancelled) {
          setFormData(record);
        }
      } catch (error) {
        console.error("Failed to load cost head:", error);

        if (!cancelled) {
          setErrorMessage(error instanceof Error ? error.message : "Failed to load cost head.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadCostHead();

    return () => {
      cancelled = true;
    };
  }, [id, isEditMode, isViewMode]);

  const updateForm = <K extends keyof CostHeadFormData>(key: K, value: CostHeadFormData[K]) => {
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

      const payload = buildCostHeadPayload(formData);

      if (isEditMode && id) {
        await updateCostHead(id, payload);
      } else {
        await createCostHead(payload);
      }

      router.push("/inventory/costhead");
      router.refresh();
    } catch (error) {
      console.error(isEditMode ? "Failed to update cost head:" : "Failed to create cost head:", error);
      setErrorMessage(error instanceof Error ? error.message : isEditMode ? "Failed to update cost head." : "Failed to create cost head.");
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
            Loading cost head...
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
          <p className="text-xs font-medium text-slate-500">Inventory Management · Cost Head</p>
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
              className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-70 hover:c ursor-pointer"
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
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Cost Head Setup</h3>
            </div>
            <p className="text-xs leading-relaxed text-slate-500">
              Cost heads classify additional charges such as freight, duty, handling, and expense amounts used in landed cost calculations.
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

  if (field.type === "checkbox") {
    return (
      <label className={`${wrapperClass} flex cursor-pointer items-center justify-between rounded-xl border border-slate-100 bg-slate-50/60 p-4`}>
        <span className="text-xs font-bold uppercase tracking-wider text-slate-600">{field.label}</span>
        <input
          type="checkbox"
          disabled={disabled}
          checked={Boolean(value)}
          onChange={(event) => onChange(event.target.checked)}
          className="h-5 w-5 rounded border-slate-300 accent-accent-blue disabled:cursor-not-allowed"
        />
      </label>
    );
  }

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
