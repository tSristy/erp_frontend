"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Package, Save, Undo2 } from "lucide-react";
import type { InventoryFieldConfig } from "@/types/inventory/inventory";
import type { BusinessPartnerFormData } from "@/types/inventory/business-partner";
import { inventorySelectOptions } from "@/services/inventory/inventory-service";
import { api } from "@/utils/api.service";
import {
  buildBusinessPartnerPayload,
  createBusinessPartner,
  emptyBusinessPartnerFormData,
  getBusinessPartnerByCode,
  updateBusinessPartner,
} from "@/services/inventory/business-partner-service";

type ManageMode = "create" | "edit" | "view";

type BusinessPartnerFormProps = {
  mode?: ManageMode;
  id?: string | null;
};

const formSections: Array<{ title: string; description?: string; fields: InventoryFieldConfig[] }> = [
  {
    title: "Partner Profile",
    description: "Core business partner identity and contact information.",
    fields: [
      { key: "code", label: "Code", type: "text", required: true },
      { key: "name", label: "Name", type: "text", required: true },
      { key: "partnerType", label: "Partner Type", type: "select", options: inventorySelectOptions.partnerTypes },
      { key: "role", label: "Role", type: "select", options: inventorySelectOptions.roleTypes },
      { key: "email", label: "Email", type: "email" },
      { key: "phone", label: "Phone", type: "text" },
      { key: "mobile", label: "Mobile", type: "text" },
      { key: "website", label: "Website", type: "text" },
      { key: "remarks", label: "Remarks", type: "textarea", colSpan: "full" },
    ],
  },
  {
    title: "Address",
    description: "Address information for billing or shipping.",
    fields: [
      {
        key: "addressType",
        label: "Address Type",
        type: "select",
        options: [
          { value: "BILLING", label: "Billing" },
          { value: "SHIPPING", label: "Shipping" },
        ],
      },
      { key: "country", label: "Country", type: "text" },
      { key: "city", label: "City", type: "text" },
      { key: "zipCode", label: "Zip Code", type: "text" },
      { key: "addressLine", label: "Address Line", type: "textarea", colSpan: "full" },
    ],
  },
  {
    title: "Financial",
    description: "Partner credit, tax, currency and bank details.",
    fields: [
      { key: "creditLimit", label: "Credit Limit", type: "number" },
      { key: "paymentTermDays", label: "Payment Term Days", type: "number" },
      {
        key: "currency",
        label: "Currency",
        type: "select",
        options: [
          { value: "BDT", label: "BDT" },
          { value: "USD", label: "USD" },
        ],
      },
      { key: "taxNumber", label: "Tax Number", type: "text" },
      { key: "vatNumber", label: "VAT Number", type: "text" },
      { key: "bankAccount", label: "Bank Account", type: "text" },
      { key: "equityPercentage", label: "Equity Percentage (%)", type: "number" },
    ],
  },
  {
    title: "Accounts",
    description: "ERP account mapping for this partner.",
    fields: [
      { key: "grnClearingAccount", label: "GRN Clearing Account", type: "text" },
      { key: "accountsReceivableAccount", label: "Accounts Receivable Account", type: "text" },
      { key: "accountsPayableAccount", label: "Accounts Payable Account", type: "text" },
      { key: "equityAccount", label: "Equity GL Account", type: "text" },
      { key: "dividendPayableAccount", label: "Dividend Payable GL", type: "text" },
    ],
  },
];

const sidebarToggleFields: Array<{
  key: "active" | "isDefault";
  label: string;
  description: string;
}> = [
  {
    key: "active",
    label: "Active",
    description: "Enable this partner for ERP transactions.",
  },
  {
    key: "isDefault",
    label: "Default Address",
    description: "Mark this address as default for the partner.",
  },
];

export default function BusinessPartnerForm({ mode = "create", id = null }: BusinessPartnerFormProps) {
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";

  const pageTitle = useMemo(() => {
    if (isViewMode) return "View Business Partner";
    if (isEditMode) return "Edit Business Partner";
    return "Create New Business Partner";
  }, [isEditMode, isViewMode]);

  return (
    <BusinessPartnerManageForm
      key={`${mode}:${id ?? "new"}`}
      id={id}
      pageTitle={pageTitle}
      isViewMode={isViewMode}
      isEditMode={isEditMode}
    />
  );
}

function BusinessPartnerManageForm({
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
  const [formData, setFormData] = useState<BusinessPartnerFormData>(emptyBusinessPartnerFormData);
  const [loading, setLoading] = useState(isViewMode || isEditMode);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [accountOptions, setAccountOptions] = useState<InventorySelectOption[]>([]);

  const dynamicFormSections = useMemo(() => {
    return formSections.map(section => {
      let filteredFields = section.fields;

      if (section.title === "Financial") {
         filteredFields = filteredFields.filter(f => {
            if (f.key === "creditLimit") return ["CUSTOMER", "BOTH"].includes(formData.role);
            if (f.key === "paymentTermDays") return ["CUSTOMER", "VENDOR", "BOTH"].includes(formData.role);
            if (f.key === "equityPercentage") return formData.role === "SHAREHOLDER";
            return true;
         });
      }

      if (section.title === "Accounts") {
         filteredFields = filteredFields.filter(f => {
            if (f.key === "accountsReceivableAccount") return ["CUSTOMER", "BOTH"].includes(formData.role);
            if (f.key === "accountsPayableAccount" || f.key === "grnClearingAccount") return ["VENDOR", "BOTH"].includes(formData.role);
            if (f.key === "equityAccount" || f.key === "dividendPayableAccount") return formData.role === "SHAREHOLDER";
            return true;
         });
      }

      return {
        ...section,
        fields: filteredFields.map(f => {
          if (["grnClearingAccount", "accountsReceivableAccount", "accountsPayableAccount", "equityAccount", "dividendPayableAccount"].includes(f.key)) {
            return { ...f, type: "select" as const, options: accountOptions };
          }
          return f;
        })
      };
    }).filter(section => section.fields.length > 0);
  }, [accountOptions, formData.role]);

  useEffect(() => {
    let cancelled = false;

    async function loadOptions() {
      try {
        const res = await api.get('/api/finance/accounts?size=1000');
        const items = res.data?.content || res.data || [];
        if (!cancelled) {
          setAccountOptions(items.map((acc: any) => ({
            label: `${acc.name} (${acc.code})`,
            value: String(acc.id)
          })));
        }
      } catch (error) {
        console.error("Failed to load accounts", error);
      }
    }
    loadOptions();

    async function loadBusinessPartner() {
      if (!id || (!isEditMode && !isViewMode)) {
        setFormData(emptyBusinessPartnerFormData);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setErrorMessage("");
        const record = await getBusinessPartnerByCode(id);

        if (!cancelled) {
          setFormData(record);
        }
      } catch (error) {
        console.error("Failed to load business partner:", error);

        if (!cancelled) {
          setErrorMessage(error instanceof Error ? error.message : "Failed to load business partner.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadBusinessPartner();

    return () => {
      cancelled = true;
    };
  }, [id, isEditMode, isViewMode]);

  const updateForm = <K extends keyof BusinessPartnerFormData>(key: K, value: BusinessPartnerFormData[K]) => {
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

      const payload = buildBusinessPartnerPayload(formData);
      
      if (isEditMode) {
        if (!id) throw new Error("Missing ID for update");
        await updateBusinessPartner(id, payload);
      } else {
        await createBusinessPartner(payload);
      }

      router.push("/inventory/businesspartner");
      router.refresh();
    } catch (error) {
      console.error("Failed to create business partner:", error);
      setErrorMessage(error instanceof Error ? error.message : "Failed to create business partner.");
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
            Loading business partner...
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
          <p className="text-xs font-medium text-slate-500">Create a combined partner, address, role and financial profile.</p>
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
              {saving ? "Saving..." : "Save now"}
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
          {dynamicFormSections.map((section) => (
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
          <SidebarToggleCard
            title="Partner Controls"
            values={formData}
            disabled={isViewMode || saving}
            onChange={updateForm}
          />
        </div>
      </div>
    </form>
  );
}

function SidebarToggleCard({
  title,
  values,
  disabled,
  onChange,
}: {
  title: string;
  values: BusinessPartnerFormData;
  disabled: boolean;
  onChange: <K extends keyof BusinessPartnerFormData>(key: K, value: BusinessPartnerFormData[K]) => void;
}) {
  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
      <div className="mb-6 flex items-center gap-2">
        <Package size={18} className="text-accent-blue" />
        <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">{title}</h3>
      </div>

      <div className="space-y-4">
        {sidebarToggleFields.map((field) => (
          <label
            key={field.key}
            className="group flex cursor-pointer items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-4 transition-all hover:bg-white"
          >
            <div className="pr-4">
              <p className="text-xs font-bold uppercase tracking-tighter text-slate-700">{field.label}</p>
              <p className="text-[10px] text-slate-500">{field.description}</p>
            </div>
            <input
              type="checkbox"
              disabled={disabled}
              checked={values[field.key]}
              onChange={(event) => onChange(field.key, event.target.checked)}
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
                {option.label}
                {option.meta ? ` · ${option.meta}` : ""}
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
