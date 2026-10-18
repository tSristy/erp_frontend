"use client";
import SearchableSelect from "@/components/ui/SearchableSelect";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Package, Save, Undo2 } from "lucide-react";
import type { InventoryFieldConfig } from "@/types/inventory/inventory";
import type { PurchaseInvoiceFormData } from "@/types/inventory/purchase-invoice";
import { buildPurchaseInvoicePayload, createPurchaseInvoice, emptyPurchaseInvoiceFormData, getPurchaseInvoiceById, purchaseInvoiceStatusOptions, updatePurchaseInvoice } from "@/services/inventory/purchase-invoice-service";
import { fetchBusinessPartnerOptions } from "@/services/inventory/business-partner-service";
import { fetchGoodsReceiptOptions, getGoodsReceiptById } from "@/services/inventory/goods-receipt-service";
import { fetchPurchaseOrderOptions } from "@/services/inventory/purchase-order-service";
import { fetchProductOptions, getProductById } from "@/services/inventory/product-service";

type ManageMode = "create" | "edit" | "view";
type PurchaseInvoiceFormProps = { mode?: ManageMode; id?: string | null; };

function formatVariantOptions(variants: any[]): { value: string; label: string; }[] {
  return (variants || []).map((v: any) => {
    let attrLabel = "";
    try {
      if (v.attributesJson && v.attributesJson !== "null") {
        const parsed = typeof v.attributesJson === "string" ? JSON.parse(v.attributesJson) : v.attributesJson;
        if (parsed && typeof parsed === "object" && Object.keys(parsed).length > 0) {
          attrLabel = Object.entries(parsed)
            .filter(([, val]) => val !== null && val !== undefined && val !== "")
            .map(([k, val]) => `${k}: ${val}`)
            .join(", ");
        } else if (parsed && typeof parsed !== "object" && String(parsed) !== "null") {
          attrLabel = String(parsed);
        }
      }
    } catch {
      if (v.attributesJson && v.attributesJson !== "null") {
        attrLabel = String(v.attributesJson);
      }
    }
    const label = attrLabel ? `${v.sku || v.id} (${attrLabel})` : v.sku || String(v.id);
    return {
      value: String(v.id),
      label,
    };
  });
}

export default function PurchaseInvoiceForm({ mode = "create", id = null }: PurchaseInvoiceFormProps) {
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";
  const pageTitle = useMemo(() => isViewMode ? "View Purchase Invoice" : isEditMode ? "Edit Purchase Invoice" : "Create New Purchase Invoice", [isEditMode, isViewMode]);
  return <PurchaseInvoiceManageForm key={`${mode}:${id ?? "new"}`} id={id} pageTitle={pageTitle} isViewMode={isViewMode} isEditMode={isEditMode} />;
}

function PurchaseInvoiceManageForm({ id, pageTitle: initialPageTitle, isViewMode: initialIsViewMode, isEditMode: initialIsEditMode }: { id: string | null; pageTitle: string; isViewMode: boolean; isEditMode: boolean; }) {
  const router = useRouter();
  const [formData, setFormData] = useState<PurchaseInvoiceFormData>(emptyPurchaseInvoiceFormData);
  const [loading, setLoading] = useState(initialIsEditMode || initialIsViewMode);
  const isLockedNonDraft =
    initialIsEditMode &&
    !loading &&
    Boolean(formData.status) &&
    String(formData.status).toUpperCase() !== "DRAFT";
  const isViewMode = initialIsViewMode || isLockedNonDraft;
  const isEditMode = initialIsEditMode && !isLockedNonDraft;
  const pageTitle = isLockedNonDraft ? "View Purchase Invoice" : initialPageTitle;
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [selectOptions, setSelectOptions] = useState({
    vendors: [] as { value: string; label: string; meta?: string; }[],
    purchaseOrders: [] as { value: string; label: string; meta?: string; }[],
    goodsReceipts: [] as { value: string; label: string; meta?: string; vendorId?: string; purchaseOrderId?: string; totalAmount?: string; }[],
    products: [] as { value: string; label: string; meta?: string; }[],
  });
  const [variantsMap, setVariantsMap] = useState<Record<string, { value: string; label: string; }[]>>({});

  useEffect(() => {
    let cancelled = false;

    async function loadSelectOptions() {
      const [vendors, purchaseOrders, goodsReceipts, products] = await Promise.allSettled([
        fetchBusinessPartnerOptions(),
        fetchPurchaseOrderOptions(),
        fetchGoodsReceiptOptions(),
        import("@/services/inventory/product-service").then(m => m.fetchProductOptions())
      ]);

      if (cancelled) return;

      setSelectOptions((previous) => ({
        vendors: vendors.status === "fulfilled" ? vendors.value : previous.vendors,
        purchaseOrders: purchaseOrders.status === "fulfilled" ? purchaseOrders.value : previous.purchaseOrders,
        goodsReceipts: goodsReceipts.status === "fulfilled" ? goodsReceipts.value : previous.goodsReceipts,
        products: products.status === "fulfilled" ? products.value : previous.products,
      }));
    }

    loadSelectOptions().catch((error) => {
      console.error("Failed to load purchase invoice dropdown options:", error);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const loadVariantsForProducts = async (productIds: string[]) => {
    const uniqueIds = Array.from(new Set(productIds.filter(Boolean)));
    if (uniqueIds.length === 0) return {};
    try {
      const variantEntries = await Promise.allSettled(
        uniqueIds.map(async (productId) => {
          const prod = await getProductById(productId);
          return {
            productId,
            options: prod?.variants && prod.variants.length > 0 ? formatVariantOptions(prod.variants) : [],
          };
        })
      );
      const newVariantsMap: Record<string, { value: string; label: string; }[]> = {};
      for (const res of variantEntries) {
        if (res.status === "fulfilled") {
          newVariantsMap[res.value.productId] = res.value.options;
        }
      }
      setVariantsMap((prev) => ({ ...prev, ...newVariantsMap }));
      return newVariantsMap;
    } catch (err) {
      console.error("Failed to load product variants:", err);
      return {};
    }
  };

  useEffect(() => {
    let cancelled = false;
    async function loadPurchaseInvoice() {
      if (!id || (!initialIsEditMode && !initialIsViewMode)) {
        setFormData(emptyPurchaseInvoiceFormData);
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        setErrorMessage("");
        const record = await getPurchaseInvoiceById(id);
        if (!cancelled) {
          setFormData(record);

          const productIds = (record.details || []).map((d) => String(d.product)).filter(Boolean);
          void loadVariantsForProducts(productIds);

          // Ensure the loaded GRN and PO are injected into the select options if they are missing
          setSelectOptions(prev => {
            const newOptions = { ...prev };

            if (record.goodsReceiptId && !prev.goodsReceipts.find(g => g.value === record.goodsReceiptId)) {
              newOptions.goodsReceipts = [...prev.goodsReceipts, { value: record.goodsReceiptId, label: record.grnNo || `GRN ${record.goodsReceiptId}`, vendorId: record.vendorId }];
            }

            if (record.purchaseOrderId && !prev.purchaseOrders.find(p => p.value === record.purchaseOrderId)) {
              newOptions.purchaseOrders = [...prev.purchaseOrders, { value: record.purchaseOrderId, label: record.poNo || `PO ${record.purchaseOrderId}` }];
            }

            return newOptions;
          });
        }
      } catch (error) {
        console.error("Failed to load purchase invoice:", error);
        if (!cancelled) setErrorMessage(error instanceof Error ? error.message : "Failed to load purchase invoice.");
      } finally { if (!cancelled) setLoading(false); }
    }
    loadPurchaseInvoice();
    return () => { cancelled = true; };
  }, [id, initialIsEditMode, initialIsViewMode]);

  const updateForm = <K extends keyof PurchaseInvoiceFormData>(key: K, value: PurchaseInvoiceFormData[K]) => setFormData((previous) => ({ ...previous, [key]: value }));

  const filteredGoodsReceipts = useMemo(() => {
    if (!formData.vendorId) return selectOptions.goodsReceipts;
    return selectOptions.goodsReceipts.filter((grn) => grn.vendorId === formData.vendorId);
  }, [formData.vendorId, selectOptions.goodsReceipts]);

  useEffect(() => {
    if (isEditMode || isViewMode || !formData.goodsReceiptId) return;

    let cancelled = false;

    async function loadGoodsReceiptSource() {
      try {
        const selectedGrn = selectOptions.goodsReceipts.find(
          (option) => option.value === formData.goodsReceiptId,
        );
        const grnData = await getGoodsReceiptById(formData.goodsReceiptId);

        if (cancelled) return;

        let poDetails: any[] = [];
        const poId = grnData.purchaseOrderId || selectedGrn?.purchaseOrderId;
        if (poId) {
          try {
            const { getPurchaseOrderById } = await import(
              "@/services/inventory/purchase-order-service"
            );
            const poData = await getPurchaseOrderById(poId);
            poDetails = poData?.details || [];
          } catch (e) {
            console.error("Failed to load PO details for GRN fallback:", e);
          }
        }

        const details = (grnData.details || []).map((detail, index) => {
          const quantity = detail.quantity || "0";
          const unitPrice = detail.unitCost || "0";
          const poMatch = poDetails.find(
            (p: any) => String(p.product ?? p.productId) === String(detail.productId)
          );
          const rawVariant =
            detail.variant ||
            detail.variantId ||
            poMatch?.variant ||
            poMatch?.variantId ||
            "";
          const variantId = rawVariant ? String(rawVariant) : "";

          return {
            id: Date.now() + index,
            product: detail.productId ? String(detail.productId) : "",
            variant: variantId,
            variantId: variantId,
            quantity,
            unitPrice,
            lineTotal: (
              (Number.parseFloat(quantity) || 0) *
              (Number.parseFloat(unitPrice) || 0)
            ).toFixed(2),
          };
        });

        const productIds = details.map((d) => String(d.product)).filter(Boolean);
        await loadVariantsForProducts(productIds);

        if (cancelled) return;

        setFormData((previous) => ({
          ...previous,
          vendorId:
            grnData.vendorId ||
            selectedGrn?.vendorId ||
            previous.vendorId,
          purchaseOrderId:
            grnData.purchaseOrderId ||
            selectedGrn?.purchaseOrderId ||
            previous.purchaseOrderId,
          details,
        }));
      } catch (error) {
        console.error("Failed to load Goods Receipt data for purchase invoice:", error);
        if (!cancelled) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Failed to load Goods Receipt data.",
          );
        }
      }
    }

    loadGoodsReceiptSource();

    return () => {
      cancelled = true;
    };
  }, [formData.goodsReceiptId, isEditMode, isViewMode, selectOptions.goodsReceipts]);

  useEffect(() => {
    if (
      isEditMode ||
      isViewMode ||
      formData.goodsReceiptId ||
      !formData.purchaseOrderId
    ) {
      return;
    }

    let cancelled = false;

    async function loadPurchaseOrderSource() {
      try {
        const { getPurchaseOrderById } = await import(
          "@/services/inventory/purchase-order-service"
        );
        const poData = await getPurchaseOrderById(formData.purchaseOrderId);

        if (cancelled) return;

        const details = (poData.details || []).map((detail: any, index: number) => {
          const quantity = String(detail.orderedQty || "0");
          const unitPrice = String(detail.unitPrice || "0");
          const variantId = String(detail.variant || detail.variantId || "");

          return {
            id: Date.now() + index,
            product: String(detail.product || ""),
            variant: variantId,
            variantId: variantId,
            quantity,
            unitPrice,
            lineTotal: (
              (Number.parseFloat(quantity) || 0) *
              (Number.parseFloat(unitPrice) || 0)
            ).toFixed(2),
          };
        });

        const productIds = details.map((d: any) => String(d.product)).filter(Boolean);
        await loadVariantsForProducts(productIds);

        if (cancelled) return;

        setFormData((previous) => ({
          ...previous,
          details,
        }));
      } catch (error) {
        console.error("Failed to load Purchase Order details:", error);
      }
    }

    loadPurchaseOrderSource();

    return () => {
      cancelled = true;
    };
  }, [formData.goodsReceiptId, formData.purchaseOrderId, isEditMode, isViewMode]);

  useEffect(() => {
    setFormData((prev) => {
      let subTotal = 0;
      prev.details.forEach((detail) => {
        subTotal += parseFloat(detail.lineTotal) || 0;
      });
      const taxAmount = parseFloat(prev.taxAmount) || 0;
      const discountAmount = parseFloat(prev.discountAmount) || 0;
      const totalAmount = subTotal + taxAmount - discountAmount;
      return { ...prev, totalAmount: totalAmount.toFixed(2) };
    });
  }, [formData.details, formData.taxAmount, formData.discountAmount]);

  const formSections = useMemo<Array<{ title: string; description?: string; fields: InventoryFieldConfig[]; }>>(() => [
    {
      title: "Purchase Invoice Information",
      description: "Create purchase invoice header and amount information.",
      fields: [
        { key: "invoiceNo", label: "Invoice No", type: "text", readOnly: isEditMode || isViewMode, placeholder: "Leave empty to auto-generate", colSpan: "half" },
        { key: "invoiceDate", label: "Invoice Date", type: "date", colSpan: "half" },
        { key: "vendorId", label: "Vendor", type: "select", searchable: true, options: selectOptions.vendors, colSpan: "half" },
        { key: "purchaseOrderId", label: "Purchase Order", type: "select", searchable: true, options: selectOptions.purchaseOrders, colSpan: "half" },
        { key: "goodsReceiptId", label: "Goods Receipt", type: "select", searchable: true, options: filteredGoodsReceipts, colSpan: "half" },
        { key: "totalAmount", label: "Total Amount", type: "number", colSpan: "half", readOnly: true },
        { key: "taxAmount", label: "Tax Amount", type: "number", colSpan: "half" },
        { key: "discountAmount", label: "Discount Amount", type: "number", colSpan: "half" },
        { key: "status", label: "Status", type: "select", options: purchaseInvoiceStatusOptions, colSpan: "half" },
        { key: "remarks", label: "Remarks", type: "textarea", colSpan: "full" },
      ],
    },
  ], [selectOptions, filteredGoodsReceipts, isEditMode, isViewMode]);


  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isViewMode) { router.back(); return; }
    try {
      setSaving(true);
      setErrorMessage("");
      const resolvedInvoiceNo = formData.invoiceNo?.trim() || `INV-${Date.now()}`;
      const payload = buildPurchaseInvoicePayload({
        ...formData,
        invoiceNo: resolvedInvoiceNo,
      });
      if (isEditMode && id) {
        await updatePurchaseInvoice(id, payload);
      } else {
        await createPurchaseInvoice(payload);
      }
      router.push("/inventory/purchase-invoice");
      router.refresh();
    } catch (error) {
      console.error(isEditMode ? "Failed to update purchase invoice:" : "Failed to create purchase invoice:", error);
      setErrorMessage(error instanceof Error ? error.message : isEditMode ? "Failed to update purchase invoice." : "Failed to create purchase invoice.");
    } finally { setSaving(false); }
  };

  if (loading) return <div className="min-h-screen bg-white p-10 font-sans"><div className="py-5"><div className="z-50 h-1 w-full overflow-hidden bg-gray-200"><div className="h-full animate-linear-loading bg-blue-100" /></div><div className="animate-pulse py-20 text-center text-sm text-slate-400">Loading purchase invoice...</div></div></div>;

  return (
    <form onSubmit={handleSubmit} className="min-h-screen bg-white px-10 pb-36 font-sans">
      <div className="sticky left-0 right-0 top-0 z-10 mx-auto flex items-center justify-between bg-white py-10"><div><h1 className="text-xl font-semibold tracking-tight text-slate-900">{pageTitle}</h1><p className="text-xs font-medium text-slate-500">Inventory Management · Purchase Invoice</p></div><div className="flex items-center gap-3"><button type="button" onClick={() => router.back()} className="flex items-center gap-2 rounded-lg px-5 py-2 text-xs font-bold uppercase text-slate-500 transition-all hover:bg-slate-50 hover:cursor-pointer"><Undo2 size={16} />{isViewMode ? "Back" : "Discard"}</button>{!isViewMode && <button type="submit" disabled={saving} className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-70 hover:cursor-pointer"><Save size={16} />{saving ? "Saving..." : isEditMode ? "Update" : "Save now"}</button>}</div></div>
      {errorMessage && <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">{errorMessage}</div>}
      <div className="mx-auto grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          {formSections.map((section) => <InventoryFormSection key={section.title} title={section.title} description={section.description} fields={section.fields} formData={formData} disabled={isViewMode || saving} onChange={updateForm} />)}
          <PurchaseInvoiceDetailsSection
            details={formData.details}
            variantsMap={variantsMap}
            setVariantsMap={setVariantsMap}
            disabled={isViewMode || saving}
            productOptions={selectOptions.products}
            onChange={(details) => updateForm("details", details)}
          />
        </div>
        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
            <div className="mb-3 flex items-center gap-2"><Package size={18} className="text-accent-blue" />
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Invoice Setup</h3>
            </div>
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
  const inputClasses = "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500 read-only:cursor-not-allowed read-only:bg-slate-50 read-only:text-slate-500";
  const wrapperClass = field.colSpan === "full" ? "md:col-span-2" : "";
  const isFieldDisabled = disabled || field.disabled;

  return (
    <div className={wrapperClass}>
      <label className="mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500">{field.label}</label>
      {field.type === "select" ? (
        <div className="relative">
          {field.searchable ? (
            <SearchableSelect disabled={isFieldDisabled} required={field.required} value={String(value ?? "")} onChange={(e) => !field.readOnly && onChange(e.target.value)} className={`${inputClasses} appearance-none pr-10`}>
              <option value="">Select {field.label}</option>
              {field.options?.map((option) => <option key={option.value} value={option.value}>{option.label}{option.meta ? ` · ${option.meta}` : ""}</option>)}
            </SearchableSelect>
          ) : (
            <select disabled={isFieldDisabled} required={field.required} value={String(value ?? "")} onChange={(e) => !field.readOnly && onChange(e.target.value)} className={`${inputClasses} appearance-none pr-10`}>
              <option value="">Select {field.label}</option>
              {field.options?.map((option) => <option key={option.value} value={option.value}>{option.label}{option.meta ? ` · ${option.meta}` : ""}</option>)}
            </select>
          )}
          <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
        </div>
      ) : field.type === "textarea" ? (
        <textarea disabled={isFieldDisabled} readOnly={field.readOnly} required={field.required} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} rows={4} placeholder={field.placeholder ?? `Enter ${field.label.toLowerCase()}`} className={inputClasses} />
      ) : (
        <input type={field.type} disabled={isFieldDisabled} readOnly={field.readOnly} required={field.required} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} placeholder={field.placeholder ?? `Enter ${field.label.toLowerCase()}`} className={inputClasses} />
      )}
    </div>
  );
}

function PurchaseInvoiceDetailsSection({
  details,
  variantsMap,
  setVariantsMap,
  disabled,
  productOptions,
  onChange,
}: {
  details: import("@/types/inventory/purchase-invoice").PurchaseInvoiceDetailFormData[];
  variantsMap: Record<string, { value: string; label: string; }[]>;
  setVariantsMap: React.Dispatch<React.SetStateAction<Record<string, { value: string; label: string; }[]>>>;
  disabled: boolean;
  productOptions: { value: string; label: string; meta?: string; }[];
  onChange: (details: import("@/types/inventory/purchase-invoice").PurchaseInvoiceDetailFormData[]) => void;
}) {
  // Keep detail creation local so the form stays synchronous and predictable.
  const createDetail = () => ({ id: Date.now(), product: "", variant: "", variantId: "", quantity: "", unitPrice: "", lineTotal: "" });
  const handleAddDetail = () => onChange([...details, createDetail()]);

  const updateDetail = async (index: number, patch: Partial<import("@/types/inventory/purchase-invoice").PurchaseInvoiceDetailFormData>) => {
    const updatedDetails = details.map((detail, current) => (current === index ? { ...detail, ...patch } : detail));
    if (patch.product) {
      try {
        const prod = await getProductById(patch.product);
        if (prod.variants && prod.variants.length > 0) {
          setVariantsMap(prev => ({
            ...prev,
            [patch.product as string]: formatVariantOptions(prod.variants)
          }));
        } else {
          setVariantsMap(prev => ({ ...prev, [patch.product as string]: [] }));
          updatedDetails[index].variant = "";
          updatedDetails[index].variantId = "";
        }
      } catch (e) {
        console.error("Failed to load product variants", e);
      }
    }

    if (patch.variantId !== undefined) {
      updatedDetails[index].variant = patch.variantId;
    }

    // Recalculate line total if qty or price changes
    if (patch.quantity !== undefined || patch.unitPrice !== undefined) {
      const q = parseFloat(updatedDetails[index].quantity) || 0;
      const p = parseFloat(updatedDetails[index].unitPrice) || 0;
      updatedDetails[index].lineTotal = (q * p).toFixed(2);
    }

    onChange(updatedDetails);
  };

  const removeDetail = (index: number) => {
    onChange(details.filter((_, current) => current !== index));
  };

  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
      <div className="mb-6 flex items-center justify-between border-b border-slate-50 pb-4">
        <div className="flex items-center gap-2">
          <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
            <Package size={18} />
          </div>
          <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Invoice Line Items</h3>
        </div>
        {!disabled && (
          <button type="button" onClick={handleAddDetail} className="flex items-center gap-2 rounded-lg bg-accent-blue px-4 py-2 text-xs font-bold uppercase text-white hover:bg-blue-700 hover:cursor-pointer">
            + Add Line
          </button>
        )}
      </div>
      <div className="space-y-4">
        {details.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center text-sm font-medium text-slate-400">
            No lines added yet.
          </div>
        ) : (
          details.map((detail, index) => (
            <div key={detail.id} className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm transition-all hover:border-blue-100 hover:shadow-md">
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-500">{index + 1}</span>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">Line Detail</h4>
                </div>
                {!disabled && (
                  <button type="button" onClick={() => removeDetail(index)} className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-500">
                    Delete
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
                <SmallSelect
                  label="Product" value={detail.product}
                  options={productOptions}
                  disabled={disabled} onChange={(value) => updateDetail(index, { product: value })}
                />
                {(variantsMap[detail.product] && variantsMap[detail.product].length > 0) && (
                  <SmallSelect
                    label="Variant"
                    value={detail.variantId || detail.variant || ""}
                    options={variantsMap[detail.product]}
                    disabled={disabled}
                    onChange={(value) => updateDetail(index, { variantId: value, variant: value })}
                  />
                )}
                <SmallInput
                  label="Quantity" value={detail.quantity}
                  disabled={disabled} onChange={(value) => updateDetail(index, { quantity: value })}
                />
                <SmallInput
                  label="Unit Price" value={detail.unitPrice}
                  disabled={disabled} onChange={(value) => updateDetail(index, { unitPrice: value })}
                />
                <SmallInput
                  label="Line Total" value={detail.lineTotal} readOnly={true}
                  disabled={disabled} onChange={(value) => updateDetail(index, { lineTotal: value })}
                />
              </div>
            </div>
          )))}
      </div>
    </div>
  );
}

function SmallInput({ label, value, disabled, readOnly, onChange }: { label: string; value: string; disabled: boolean; readOnly?: boolean; onChange: (value: string) => void; }) {
  return (
    <div>
      <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500">{label}</label>
      <input readOnly={readOnly} disabled={disabled} value={value} onChange={(event) => onChange(event.target.value)} className={`w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-accent-blue disabled:bg-slate-50 ${readOnly ? 'bg-slate-50 cursor-not-allowed' : ''}`} />
    </div>
  );
}

function SmallSelect({ label, value, options, disabled, onChange }: { label: string; value: string; options: { value: string; label: string; meta?: string; }[]; disabled: boolean; onChange: (value: string) => void; }) {
  return (
    <div>
      <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500">{label}</label>
      <SearchableSelect disabled={disabled} value={value} onChange={(event) => onChange(event.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-accent-blue disabled:bg-slate-50">
        <option value="">Select {label}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>{option.label} {option.meta ? `(${option.meta})` : ""}</option>
        ))}
      </SearchableSelect>
    </div>
  );
}
