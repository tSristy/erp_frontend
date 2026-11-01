"use client";
import SearchableSelect from "@/components/ui/SearchableSelect";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Package, Save, Undo2 } from "lucide-react";
import type { InventoryFieldConfig, InventorySelectOption } from "@/types/inventory/inventory";
import type { LandedCostVoucherFormData } from "@/types/inventory/landed-cost";
import { buildLandedCostVoucherPayload, createLandedCostVoucher, emptyLandedCostVoucherFormData, getLandedCostVoucherById, postLandedCostVoucher } from "@/services/inventory/landed-cost-service";
import { fetchGoodsReceiptOptions, getGoodsReceiptById } from "@/services/inventory/goods-receipt-service";
import { fetchCostHeadOptions } from "@/services/inventory/cost-head-service";
import { fetchPurchaseInvoiceOptions } from "@/services/inventory/purchase-invoice-service";
import { getPurchaseOrderById } from "@/services/inventory/purchase-order-service";
import { Trash2, Plus } from "lucide-react";

type ManageMode = "create" | "edit" | "view";

type LandedCostFormProps = {
  mode?: ManageMode;
  id?: string | null;
};

const formSections: Array<{ title: string; description?: string; fields: InventoryFieldConfig[]; }> = [
  {
    title: "Voucher Information",
    description: "Create landed cost voucher header information.",
    fields: [
      { key: "voucherNo", label: "Voucher No", type: "text", required: false, colSpan: "half", readOnly: true, placeholder: "Auto-generated on save" },
      { key: "postingDate", label: "Posting Date", type: "date", required: true, colSpan: "half" },
      { key: "referenceNo", label: "Reference No", type: "text", colSpan: "half" },
      { key: "goodsReceipt", label: "Goods Receipt", type: "select", required: true, colSpan: "half" },
      { key: "totalSecondaryCost", label: "Total Secondary Cost", type: "number", required: true, colSpan: "half", readOnly: true },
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
  const [loading, setLoading] = useState<boolean>(true); // Default to true while loading options
  const [saving, setSaving] = useState(false);
  const [posting, setPosting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const [goodsReceiptOptions, setGoodsReceiptOptions] = useState<InventorySelectOption[]>([]);
  const [costHeadOptions, setCostHeadOptions] = useState<InventorySelectOption[]>([]);
  const [purchaseInvoiceOptions, setPurchaseInvoiceOptions] = useState<InventorySelectOption[]>([]);

  useEffect(() => {
    let cancelled = false;

    async function loadOptionsAndData() {
      try {
        setLoading(true);
        const [grnOpts, chOpts, piOpts] = await Promise.all([
          fetchGoodsReceiptOptions(),
          fetchCostHeadOptions(),
          fetchPurchaseInvoiceOptions()
        ]);

        if (cancelled) return;
        setGoodsReceiptOptions(grnOpts);
        setCostHeadOptions(chOpts);
        setPurchaseInvoiceOptions(piOpts);

        if (id && isViewMode) {
          const record = await getLandedCostVoucherById(id);
          if (!cancelled) setFormData(record);
        } else {
          setFormData(emptyLandedCostVoucherFormData);
        }
      } catch (error) {
        if (!cancelled) setErrorMessage(error instanceof Error ? error.message : "Failed to load data.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadOptionsAndData();

    return () => {
      cancelled = true;
    };
  }, [id, isViewMode]);

  useEffect(() => {
    // Auto-calculate total secondary cost
    const total = formData.details.reduce((sum, row) => sum + (Number(row.amount) || 0), 0);
    setFormData((prev) => ({ ...prev, totalSecondaryCost: String(total) }));
  }, [formData.details]);

  useEffect(() => {
    if (isViewMode || !formData.goodsReceipt) return;

    let cancelled = false;

    async function autoCalculateCosts() {
      try {
        const grnData = await getGoodsReceiptById(formData.goodsReceipt as string);
        if (cancelled || !grnData.purchaseOrderId) return;

        const poData = await getPurchaseOrderById(grnData.purchaseOrderId);
        if (cancelled) return;

        const aggregatedCosts: Record<string, number> = {};

        for (const grnDetail of grnData.details) {
          const poDetail = poData.details.find(d => String(d.product) === String(grnDetail.productId));
          if (poDetail && poDetail.costs) {
            const poQty = Number(poDetail.orderedQty) || 1;
            const proportion = Number(grnDetail.quantity) / poQty;

            for (const cost of poDetail.costs) {
              if (cost.includedInInventoryCost && cost.costHead) {
                const amount = (Number(cost.amount) || 0) * proportion;
                if (!aggregatedCosts[cost.costHead]) {
                  aggregatedCosts[cost.costHead] = 0;
                }
                aggregatedCosts[cost.costHead] += amount;
              }
            }
          }
        }

        const newDetails = Object.keys(aggregatedCosts).map(costHead => ({
          costHead: costHead,
          amount: aggregatedCosts[costHead].toFixed(2),
          relatedInvoice: "",
        }));

        if (newDetails.length > 0) {
          setFormData(prev => ({ ...prev, details: newDetails }));
        }

      } catch (error) {
        console.error("Failed to auto-calculate planned costs:", error);
      }
    }

    autoCalculateCosts();

    return () => { cancelled = true; };
  }, [formData.goodsReceipt, isViewMode]);

  const activeFormSections = useMemo(() => {
    return formSections.map(section => ({
      ...section,
      fields: section.fields.map(field => {
        if (field.key === "goodsReceipt") return { ...field, options: goodsReceiptOptions };
        return field;
      })
    }));
  }, [goodsReceiptOptions]);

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
      const created = await createLandedCostVoucher(payload);
      const createdId =
        created && typeof created === "object"
          ? String((created as { id?: string | number }).id ?? "")
          : "";

      if (createdId) {
        router.push(`/inventory/landed-cost/${createdId}?mode=view`);
      } else {
        router.push("/inventory/landed-cost");
      }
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
        <div className="space-y-6 lg:col-span-8">
          {activeFormSections.map((section) => (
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

          {/* Details Table */}
          <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
            <div className="mb-8 flex items-center justify-between gap-4 border-b border-slate-50 pb-4">
              <div className="flex items-center gap-2">
                <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
                  <Package size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Secondary Costs</h3>
                  <p className="text-xs text-slate-500">Add detailed landing costs such as freight, insurance, customs.</p>
                </div>
              </div>

              {!isViewMode && (
                <button
                  type="button"
                  onClick={() => updateForm("details", [...formData.details, { costHead: "", amount: 0, relatedInvoice: "" }])}
                  className="flex shrink-0 items-center gap-1.5 rounded-lg bg-accent-blue px-4 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-colors hover:bg-blue-700 hover:cursor-pointer"
                >
                  <Plus size={14} /> Add Cost Row
                </button>
              )}
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Cost Head</th>
                    <th className="px-4 py-3 w-48">Amount</th>
                    <th className="px-4 py-3">Related Invoice (Optional)</th>
                    {!isViewMode && <th className="px-4 py-3 w-16 text-center">Action</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {formData.details.map((detail, index) => (
                    <tr key={index} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-4 py-2">
                        <SearchableSelect
                          disabled={isViewMode || saving}
                          value={detail.costHead}
                          onChange={(e) => {
                            const newDetails = [...formData.details];
                            newDetails[index].costHead = e.target.value;
                            updateForm("details", newDetails);
                          }}
                          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-accent-blue disabled:bg-slate-50 appearance-none"
                        >
                          <option value="" disabled>Select Cost Head</option>
                          {costHeadOptions.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                        </SearchableSelect>
                      </td>
                      <td className="px-4 py-2">
                        <input
                          type="number"
                          disabled={isViewMode || saving}
                          value={detail.amount}
                          onChange={(e) => {
                            const newDetails = [...formData.details];
                            newDetails[index].amount = e.target.value;
                            updateForm("details", newDetails);
                          }}
                          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-accent-blue disabled:bg-slate-50"
                        />
                      </td>
                      <td className="px-4 py-2">
                        <SearchableSelect
                          disabled={isViewMode || saving}
                          value={detail.relatedInvoice || ""}
                          onChange={(e) => {
                            const newDetails = [...formData.details];
                            newDetails[index].relatedInvoice = e.target.value;
                            updateForm("details", newDetails);
                          }}
                          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-accent-blue disabled:bg-slate-50 appearance-none"
                        >
                          <option value="">None</option>
                          {purchaseInvoiceOptions.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                        </SearchableSelect>
                      </td>
                      {!isViewMode && (
                        <td className="px-4 py-2 text-center">
                          <button
                            type="button"
                            onClick={() => {
                              const newDetails = formData.details.filter((_, i) => i !== index);
                              updateForm("details", newDetails.length > 0 ? newDetails : [{ costHead: "", amount: 0, relatedInvoice: "" }]);
                            }}
                            className="erp-delete-icon-button"
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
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
      <label className="mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500">{field.label}</label>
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
      ) : field.type === "select" ? (
        field.searchable ? (
          <SearchableSelect
            disabled={disabled}
            required={field.required}
            value={String(value ?? "")}
            onChange={(event) => onChange(event.target.value)}
            className={`${inputClasses} appearance-none`}
          >
            <option value="" disabled>Select {field.label}</option>
            {field.options?.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label} {opt.meta ? `(${opt.meta})` : ""}
              </option>
            ))}
          </SearchableSelect>
        ) : (
          <select
            disabled={disabled}
            required={field.required}
            value={String(value ?? "")}
            onChange={(event) => onChange(event.target.value)}
            className={`${inputClasses} appearance-none`}
          >
            <option value="" disabled>Select {field.label}</option>
            {field.options?.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label} {opt.meta ? `(${opt.meta})` : ""}
              </option>
            ))}
          </select>
        )
      ) : (
        <input
          type={field.type}
          disabled={disabled || field.readOnly}
          readOnly={field.readOnly}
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
