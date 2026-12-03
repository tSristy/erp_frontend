"use client";
import SearchableSelect from "@/components/ui/SearchableSelect";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Package, Save, Undo2, Building2, Store } from "lucide-react";
import type { InventoryFieldConfig, InventorySelectOption } from "@/types/inventory/inventory";
import type { BusinessPartnerFormData } from "@/types/inventory/business-partner";
import { inventorySelectOptions } from "@/services/inventory/inventory-service";
import { api } from "@/utils/api.service";
import { buildBusinessPartnerPayload, createBusinessPartner, emptyBusinessPartnerFormData, getBusinessPartnerByCode, updateBusinessPartner } from "@/services/inventory/business-partner-service";
import { fetchTerritoryOptions } from "@/services/organizations/territory-service";

type ManageMode = "create" | "edit" | "view";

type BusinessPartnerFormProps = {
  mode?: ManageMode;
  id?: string | null;
};

const generalFields: InventoryFieldConfig[] = [
  { key: "code", label: "Code", type: "text", required: true },
  { key: "name", label: "Name", type: "text", required: true },
  { key: "partnerType", label: "Partner Type", type: "select", options: inventorySelectOptions.partnerTypes },
  { key: "role", label: "Role", type: "select", options: inventorySelectOptions.roleTypes },
  { key: "vatNumber", label: "BIN (13-Digit VAT Reg No.)", type: "text", placeholder: "e.g. 001234567-0101" },
  { key: "taxNumber", label: "e-TIN (Taxpayer Identification No.)", type: "text", placeholder: "e.g. 123456789012" },
  { key: "isWithholdingEntity", label: "Designated Withholding Entity (VDS / TDS mandated)", type: "checkbox" },
  { key: "hasProofOfSubmissionReturn", label: "PSR Verified (Proof of Tax Return Submission)", type: "checkbox" },
  { key: "email", label: "Email", type: "email" },
  { key: "phone", label: "Phone", type: "text" },
  { key: "mobile", label: "Mobile", type: "text" },
  { key: "website", label: "Website", type: "text" },
  { key: "addressLine", label: "Address Line", type: "textarea", colSpan: "full" },
  { key: "city", label: "City", type: "text" },
  { key: "country", label: "Country", type: "text" },
  { key: "zipCode", label: "Zip Code", type: "text" },
  { key: "remarks", label: "Remarks", type: "textarea", colSpan: "full" },
];

export default function BusinessPartnerForm({ mode = "create", id = null }: BusinessPartnerFormProps) {
  const router = useRouter();
  const isViewMode = mode === "view";
  const [activeTab, setActiveTab] = useState("general");

  const [formData, setFormData] = useState<BusinessPartnerFormData>(emptyBusinessPartnerFormData);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [accounts, setAccounts] = useState<any[]>([]);
  const [territories, setTerritories] = useState<InventorySelectOption[]>([]);

  const pageTitle = useMemo(() => {
    if (mode === "create") return "Create Business Partner";
    if (mode === "view") return "View Business Partner";
    return "Edit Business Partner";
  }, [mode]);

  useEffect(() => {
    const fetchAccounts = async () => {
      try {
        const res = await api.get("/api/v1/finance/accounts");
        if (res.success) {
          setAccounts(res.data);
        }
      } catch (err) {
        console.error("Failed to fetch accounts:", err);
      }
    };
    fetchAccounts();
    const loadTerritories = async () => {
      try {
        const options = await fetchTerritoryOptions();
        setTerritories(options);
      } catch (err) {
        console.error("Failed to fetch territories:", err);
      }
    };
    loadTerritories();

    if (id && mode !== "create") {
      getBusinessPartnerByCode(id)
        .then((data) => setFormData(data))
        .catch((err) => setError(err.message));
    }
  }, [id, mode]);

  const selectOptions = useMemo(() => {
    const acctOptions = accounts.map((a: any) => ({
      value: a.id.toString(),
      label: `${a.code} - ${a.name}`,
    }));
    return {
      accountsReceivableAccount: acctOptions,
      territory: territories,
      accountsPayableAccount: acctOptions,
      grnClearingAccount: acctOptions,
      supplierType: [
        { value: "LOCAL", label: "Local" },
        { value: "INTERNATIONAL", label: "International" }
      ],
      customerGroup: [
        { value: "RETAIL", label: "Retail" },
        { value: "WHOLESALE", label: "Wholesale" },
        { value: "CORPORATE", label: "Corporate" }
      ],
      priceList: [
        { value: "STANDARD", label: "Standard Price List" },
        { value: "DISTRIBUTOR", label: "Distributor Price List" }
      ]
    };
  }, [accounts, territories]);

  const updateForm = (key: keyof BusinessPartnerFormData, value: any) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const payload = buildBusinessPartnerPayload(formData);
      if (mode === "create") {
        await createBusinessPartner(payload);
      } else if (id) {
        await updateBusinessPartner(id, payload);
      }
      router.push("/inventory/businesspartner");
      router.refresh();
    } catch (err: any) {
      setError(err.message || "An error occurred while saving.");
      setSaving(false);
    }
  };

  const tabs = [{ id: "general", label: "General" }];

  if (formData.role === "VENDOR" || formData.role === "BOTH") {
    tabs.push({ id: "vendor", label: "Vendor Details" });
  }

  if (formData.role === "CUSTOMER" || formData.role === "BOTH") {
    tabs.push({ id: "customer", label: "Customer Details" });
  }

  const vendorFields: InventoryFieldConfig[] = [
    { key: "supplierType", label: "Supplier Type", type: "select", options: selectOptions.supplierType },
    { key: "leadTimeDays", label: "Lead Time (Days)", type: "number" },
    { key: "vendorPaymentTermDays", label: "Payment Term (Days)", type: "number" },
    { key: "preferredVendor", label: "Preferred Vendor", type: "checkbox" },
    { key: "accountsPayableAccount", label: "A/P Account", type: "select", searchable: true, options: selectOptions.accountsPayableAccount },
    { key: "grnClearingAccount", label: "GRN Clearing Account", type: "select", searchable: true, options: selectOptions.grnClearingAccount },
  ];

  const customerFields: InventoryFieldConfig[] = [
    { key: "customerGroup", label: "Customer Group", type: "select", options: selectOptions.customerGroup },
    { key: "priceList", label: "Price List", type: "select", options: selectOptions.priceList },
    { key: "creditLimit", label: "Credit Limit", type: "number" },
    { key: "customerPaymentTermDays", label: "Payment Term (Days)", type: "number" },
    { key: "allowPartialDelivery", label: "Allow Partial Delivery", type: "checkbox" },
    { key: "territory", label: "Territory", type: "select", searchable: true, options: selectOptions.territory },
    { key: "accountsReceivableAccount", label: "A/R Account", type: "select", searchable: true, options: selectOptions.accountsReceivableAccount },
  ];

  return (
    <form onSubmit={handleSubmit} className="min-h-screen bg-white px-10 pb-36 font-sans">
      <div className="sticky left-0 right-0 top-0 z-10 mx-auto flex items-center justify-between bg-white py-10">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">{pageTitle}</h1>
          <p className="text-xs font-medium text-slate-500">Inventory Management · Business Partner</p>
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
              className="flex items-center gap-2 rounded-lg bg-accent-blue px-6 py-2 text-xs font-bold uppercase text-white shadow-lg shadow-blue-500/20 transition-all hover:bg-blue-600 disabled:cursor-not-allowed disabled:opacity-70 hover:cursor-pointer"
            >
              {saving ? (
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              ) : (
                <Save size={16} />
              )}
              {saving ? "Saving..." : "Save Partner"}
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="mx-auto mb-6 max-w-5xl rounded-lg bg-red-50 p-4 text-sm font-medium text-red-600 border border-red-100">
          {error}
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
              <div className="space-y-6">
                <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
                  <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
                    <Building2 size={18} />
                  </div>
                  <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Partner Profile</h3>
                </div>
                <div className="grid grid-cols-2 gap-x-6 gap-y-6">

                  {generalFields.map((field) => (
                    <InventoryField
                      key={field.key}
                      field={field}
                      value={formData[field.key as keyof BusinessPartnerFormData]}
                      disabled={isViewMode || saving}
                      onChange={(value) => updateForm(field.key as keyof BusinessPartnerFormData, value)}
                    />
                  ))}

                </div>
              </div>
            )}

            {activeTab === "vendor" && (
              <div className="space-y-6">
                <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
                  <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
                    <Store size={18} />
                  </div>
                  <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Vendor Setup</h3>
                </div>
                <div className="grid grid-cols-2 gap-x-6 gap-y-6">

                  {vendorFields.map((field) => (
                    <InventoryField
                      key={field.key}
                      field={field}
                      value={formData[field.key as keyof BusinessPartnerFormData]}
                      disabled={isViewMode || saving}
                      onChange={(value) => updateForm(field.key as keyof BusinessPartnerFormData, value)}
                    />
                  ))}

                </div>
              </div>
            )}

            {activeTab === "customer" && (
              <div className="space-y-6">
                <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
                  <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
                    <Package size={18} />
                  </div>
                  <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Customer Setup</h3>
                </div>
                <div className="grid grid-cols-2 gap-x-6 gap-y-6">

                  {customerFields.map((field) => (
                    <InventoryField
                      key={field.key}
                      field={field}
                      value={formData[field.key as keyof BusinessPartnerFormData]}
                      disabled={isViewMode || saving}
                      onChange={(value) => updateForm(field.key as keyof BusinessPartnerFormData, value)}
                    />
                  ))}

                </div>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-6 lg:col-span-3">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
            <div className="mb-6 flex items-center gap-2">
              <Building2 size={18} className="text-accent-blue" />
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Lifecycle</h3>
            </div>

            <div className="space-y-3">
              <div className="rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Mode</span>
                <p className="mt-1 text-xs font-semibold text-slate-700">{mode.toUpperCase()}</p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Record ID</span>
                <p className="mt-1 text-xs font-semibold text-slate-700">{id ?? "New"}</p>
              </div>
            </div>

            <div className="mt-6">
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-4 transition-all hover:bg-white">
                <div>
                  <p className="text-xs font-bold uppercase tracking-tighter text-slate-700">Active</p>
                </div>
                <input
                  disabled={isViewMode || saving}
                  type="checkbox"
                  className="h-5 w-5 rounded-md border-slate-300 accent-accent-blue disabled:cursor-not-allowed"
                  checked={formData.active}
                  onChange={(e) => updateForm("active", e.target.checked)}
                />
              </label>
            </div>
          </div>
        </div>
      </div>
    </form>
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
      <label className="mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500">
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
                  {option.label}
                  {option.meta ? ` · ${option.meta}` : ""}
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
                  {option.label}
                  {option.meta ? ` · ${option.meta}` : ""}
                </option>
              ))}
            </select>
          )}
          <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
        </div>
      ) : field.type === "checkbox" ? (
        <input
          type="checkbox"
          disabled={disabled}
          required={field.required}
          checked={Boolean(value)}
          onChange={(event) => onChange(event.target.checked)}
          className="h-5 w-5 rounded-md border-slate-300 accent-accent-blue disabled:cursor-not-allowed"
        />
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
