"use client";
import SearchableSelect from "@/components/ui/SearchableSelect";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Package, Save, Undo2 } from "lucide-react";
import type { InventoryFieldConfig, InventorySelectOption } from "@/types/inventory/inventory";
import type { VendorDetailFormData } from "@/types/inventory/vendor-detail";
import { fetchBusinessPartners } from "@/services/inventory/business-partner-service";
import { buildVendorDetailPayload, createVendorDetail, emptyVendorDetailFormData, getVendorDetailById, supplierTypeOptions, updateVendorDetail } from "@/services/inventory/vendor-detail-service";

function createFormSections(partnerOptions: InventorySelectOption[]): Array<{ title: string; description?: string; fields: InventoryFieldConfig[]; }> {
  return [
    {
      title: "Vendor Information",
      description: "Configure vendor lead time and supplier profile.",
      fields: [
        { key: "partner", label: "Partner", type: "select", searchable: true, required: true, options: partnerOptions, colSpan: "half" },
        { key: "leadTimeDays", label: "Lead Time Days", type: "number", colSpan: "half" },
        { key: "supplierType", label: "Supplier Type", type: "select", options: supplierTypeOptions, colSpan: "half" },
      ],
    },
  ];
}

type ManageMode = "create" | "edit" | "view";
type VendorDetailFormProps = { mode?: ManageMode; id?: string | null; };

export default function VendorDetailForm({ mode = "create", id = null }: VendorDetailFormProps) {
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";

  const pageTitle = useMemo(() => {
    if (isViewMode) return "View Vendor Detail";
    if (isEditMode) return "Edit Vendor Detail";
    return "Create New Vendor Detail";
  }, [isEditMode, isViewMode]);

  return (
    <VendorDetailManageForm
      key={`${mode}:${id ?? "new"}`}
      id={id}
      pageTitle={pageTitle}
      isViewMode={isViewMode}
      isEditMode={isEditMode}
    />
  );
}

function VendorDetailManageForm({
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
  const [formData, setFormData] = useState<VendorDetailFormData>(emptyVendorDetailFormData);
  const [partnerOptions, setPartnerOptions] = useState<InventorySelectOption[]>([]);
  const [loading, setLoading] = useState(isEditMode || isViewMode);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const formSections = useMemo(() => createFormSections(partnerOptions), [partnerOptions]);

  useEffect(() => {
    let cancelled = false;

    async function loadOptions() {
      try {
        const partners = await fetchBusinessPartners({ page: 1, limit: 500 });
        if (!cancelled) {
          setPartnerOptions(
            partners.data.map((partner) => ({
              value: String(partner.id),
              label: partner.name || partner.code || String(partner.id),
              meta: partner.role || partner.partnerType,
            })),
          );
        }
      } catch (error) {
        console.error("Failed to load business partners:", error);
      }
    }

    loadOptions();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadVendorDetail() {
      if (!id || (!isEditMode && !isViewMode)) {
        setFormData(emptyVendorDetailFormData);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setErrorMessage("");
        const record = await getVendorDetailById(id);
        if (!cancelled) setFormData(record);
      } catch (error) {
        console.error("Failed to load vendor detail:", error);
        if (!cancelled) setErrorMessage(error instanceof Error ? error.message : "Failed to load vendor detail.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadVendorDetail();

    return () => {
      cancelled = true;
    };
  }, [id, isEditMode, isViewMode]);

  const updateForm = <K extends keyof VendorDetailFormData>(key: K, value: VendorDetailFormData[K]) => {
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
      const payload = buildVendorDetailPayload(formData);

      if (isEditMode && id) {
        await updateVendorDetail(id, payload);
      } else {
        await createVendorDetail(payload);
      }

      router.push("/inventory/vendordetail");
      router.refresh();
    } catch (error) {
      console.error(isEditMode ? "Failed to update vendor detail:" : "Failed to create vendor detail:", error);
      setErrorMessage(error instanceof Error ? error.message : isEditMode ? "Failed to update vendor detail." : "Failed to create vendor detail.");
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
          <div className="animate-pulse py-20 text-center text-sm text-slate-400">Loading vendor detail...</div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="min-h-screen bg-white px-10 pb-36 font-sans">
      <div className="sticky left-0 right-0 top-0 z-10 mx-auto flex items-center justify-between bg-white py-10">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">{pageTitle}</h1>
          <p className="text-xs font-medium text-slate-500">Inventory Management · Vendor Detail</p>
        </div>

        <div className="flex items-center gap-3">
          <button type="button" onClick={() => router.back()} className="flex items-center gap-2 rounded-lg px-5 py-2 text-xs font-bold uppercase text-slate-500 transition-all hover:bg-slate-50 hover:cursor-pointer">
            <Undo2 size={16} /> {isViewMode ? "Back" : "Discard"}
          </button>
          {!isViewMode && (
            <button type="submit" disabled={saving} className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-70 hover:cursor-pointer">
              <Save size={16} /> {saving ? "Saving..." : isEditMode ? "Update now" : "Save now"}
            </button>
          )}
        </div>
      </div>

      {errorMessage && <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">{errorMessage}</div>}

      <div className="mx-auto grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          {formSections.map((section) => (
            <InventoryFormSection key={section.title} title={section.title} description={section.description} fields={section.fields} formData={formData} disabled={isViewMode || saving} onChange={updateForm} />
          ))}
        </div>
        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
            <div className="mb-6 flex items-center gap-2">
              <Package size={18} className="text-accent-blue" />
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Vendor Controls</h3>
            </div>
            <label className="group flex cursor-pointer items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-4 transition-all hover:bg-white">
              <div className="pr-4">
                <p className="text-xs font-bold uppercase tracking-tighter text-slate-700">Preferred Vendor</p>
                <p className="text-[10px] text-slate-500">Mark this partner as preferred for procurement.</p>
              </div>
              <input type="checkbox" disabled={isViewMode || saving} checked={formData.preferredVendor} onChange={(e) => updateForm("preferredVendor", e.target.checked)} className="h-5 w-5 shrink-0 rounded-md border-slate-300 accent-accent-blue disabled:cursor-not-allowed" />
            </label>
          </div>
        </div>
      </div>
    </form>
  );
}

function InventoryFormSection<T extends object>({ title, description, fields, formData, disabled, onChange }: { title: string; description?: string; fields: InventoryFieldConfig[]; formData: T; disabled: boolean; onChange: <K extends keyof T>(key: K, value: T[K]) => void; }) {
  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
      <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
        <div className="rounded-lg bg-blue-50 p-2 text-accent-blue"><Package size={18} /></div>
        <div>
          <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">{title}</h3>
          {description && <p className="text-xs text-slate-500">{description}</p>}
        </div>
      </div>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {fields.map((field) => (
          <InventoryField key={field.key} field={field} value={formData[field.key as keyof T]} disabled={disabled} onChange={(value) => onChange(field.key as keyof T, value as T[keyof T])} />
        ))}
      </div>
    </div>
  );
}

function InventoryField({ field, value, disabled, onChange }: { field: InventoryFieldConfig; value: unknown; disabled: boolean; onChange: (value: string | boolean) => void; }) {
  const inputClasses = "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";
  const wrapperClass = field.colSpan === "full" ? "md:col-span-2" : "";

  return (
    <div className={wrapperClass}>
      <label className="mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500">{field.label}</label>
      {field.type === "select" ? (
        <div className="relative">
          {field.searchable ? (
            <SearchableSelect disabled={disabled} required={field.required} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} className={`${inputClasses} appearance-none pr-10`}>
              <option value="">Select {field.label}</option>
              {field.options?.map((option) => <option key={option.value} value={option.value}>{option.label}{option.meta ? ` · ${option.meta}` : ""}</option>)}
            </SearchableSelect>
          ) : (
            <select disabled={disabled} required={field.required} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} className={`${inputClasses} appearance-none pr-10`}>
              <option value="">Select {field.label}</option>
              {field.options?.map((option) => <option key={option.value} value={option.value}>{option.label}{option.meta ? ` · ${option.meta}` : ""}</option>)}
            </select>
          )}
          <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
        </div>
      ) : (
        <input type={field.type} disabled={disabled} required={field.required} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} placeholder={field.placeholder ?? `Enter ${field.label.toLowerCase()}`} className={inputClasses} />
      )}
    </div>
  );
}
