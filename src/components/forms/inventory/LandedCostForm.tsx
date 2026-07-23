"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Package, Save, Undo2 } from "lucide-react";
import type { InventoryFieldConfig } from "@/types/inventory/inventory";
import type { LandedCostVoucherFormData } from "@/types/inventory/landed-cost";
import {
  buildLandedCostVoucherPayload,
  createLandedCostVoucher,
  emptyLandedCostVoucherFormData,
  getLandedCostVoucherById,
  postLandedCostVoucher,
} from "@/services/inventory/landed-cost-service";

type ManageMode = "create" | "edit" | "view";

type LandedCostFormProps = {
  mode?: ManageMode;
  id?: string | null;
};

const formSections: Array<{ title: string; description?: string; fields: InventoryFieldConfig[] }> = [
  {
    title: "Voucher Information",
    description: "Create landed cost voucher header information.",
    fields: [
      { key: "voucherNo", label: "Voucher No", type: "text", required: true, colSpan: "half" },
      { key: "postingDate", label: "Posting Date", type: "date", required: true, colSpan: "half" },
      { key: "referenceNo", label: "Reference No", type: "text", colSpan: "half" },
      { key: "totalSecondaryCost", label: "Total Secondary Cost", type: "number", required: true, colSpan: "half" },
    ],
  },
];

export default function LandedCostForm({ mode = "create", id = null }: LandedCostFormProps) {
  const isViewMode = mode === "view" || mode === "edit";
  const isEditMode = false;

  const pageTitle = useMemo(() => {
    if (isViewMode) return "View Landed Cost Voucher";
    return "Create New Landed Cost Voucher";
  }, [isViewMode]);

  return (
    <LandedCostManageForm
      key={`${isViewMode ? "view" : "create"}:${id ?? "new"}`}
      id={id}
      pageTitle={pageTitle}
      isViewMode={isViewMode}
      isEditMode={isEditMode}
    />
  );
}

function LandedCostManageForm({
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
  const [formData, setFormData] = useState<LandedCostVoucherFormData>(emptyLandedCostVoucherFormData);
  const [loading, setLoading] = useState(isViewMode);
  const [saving, setSaving] = useState(false);
  const [posting, setPosting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadVoucher() {
      if (!id || !isViewMode) {
        setFormData(emptyLandedCostVoucherFormData);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setErrorMessage("");
        const record = await getLandedCostVoucherById(id);

        if (!cancelled) {
          setFormData(record);
        }
      } catch (error) {
        console.error("Failed to load landed cost voucher:", error);

        if (!cancelled) {
          setErrorMessage(error instanceof Error ? error.message : "Failed to load landed cost voucher.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadVoucher();

    return () => {
      cancelled = true;
    };
  }, [id, isViewMode]);

  const updateForm = <K extends keyof LandedCostVoucherFormData>(key: K, value: LandedCostVoucherFormData[K]) => {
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

      const payload = buildLandedCostVoucherPayload(formData);
      await createLandedCostVoucher(payload);

      router.push("/inventory/landed-cost");
      router.refresh();
    } catch (error) {
      console.error("Failed to create landed cost voucher:", error);
      setErrorMessage(error instanceof Error ? error.message : "Failed to create landed cost voucher.");
    } finally {
      setSaving(false);
    }
  };

  const handlePost = async () => {
    if (!id || formData.status?.toUpperCase() === "POSTED") return;

    if (!confirm("Are you sure you want to post this landed cost voucher?")) return;

    try {
      setPosting(true);
      setErrorMessage("");
      await postLandedCostVoucher(id);
      const updatedRecord = await getLandedCostVoucherById(id);
      setFormData(updatedRecord);
      router.refresh();
    } catch (error) {
      console.error("Failed to post landed cost voucher:", error);
      setErrorMessage(error instanceof Error ? error.message : "Failed to post landed cost voucher.");
    } finally {
      setPosting(false);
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
            Loading landed cost voucher...
          </div>
        </div>
      </div>
    );
  }

  const isPosted = formData.status?.toUpperCase() === "POSTED";

  return (
    <form onSubmit={handleSubmit} className="min-h-screen bg-white px-10 pb-36 font-sans">
      <div className="sticky left-0 right-0 top-0 z-10 mx-auto flex items-center justify-between bg-white py-10">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">{pageTitle}</h1>
          <p className="text-xs font-medium text-slate-500">Inventory Management · Landed Cost Voucher</p>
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
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
            <div className="mb-3 flex items-center gap-2">
              <Package size={18} className="text-accent-blue" />
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Voucher Status</h3>
            </div>
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-4">
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Current Status</p>
                <p className="mt-1 text-sm font-bold text-slate-800">{formData.status || "DRAFT"}</p>
              </div>

              {isViewMode && id && (
                <button
                  type="button"
                  disabled={isPosted || posting}
                  onClick={handlePost}
                  className="w-full rounded-lg bg-accent-blue px-5 py-2.5 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isPosted ? "Already Posted" : posting ? "Posting..." : "Post Voucher"}
                </button>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
            <h3 className="mb-3 text-sm font-bold uppercase tracking-tight text-slate-800">Landed Cost Setup</h3>
            <p className="text-xs leading-relaxed text-slate-500">
              This voucher records secondary costs and can be posted using the backend posting endpoint after review.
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
      <label className={`${wrapperClass} group flex cursor-pointer items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-4 transition-all hover:bg-white`}>
        <div>
          <p className="text-xs font-bold uppercase tracking-tighter text-slate-700">{field.label}</p>
          <p className="text-[10px] text-slate-500">Toggle this option for the voucher.</p>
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
      <label className="mb-1.5 ml-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500">{field.label}</label>
      {field.type === "textarea" ? (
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
