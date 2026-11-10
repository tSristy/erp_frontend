"use client";
import SearchableSelect from "@/components/ui/SearchableSelect";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, ExternalLink, Package, Save, Send, Undo2, Plus, Trash2 } from "lucide-react";
import type { InventoryFieldConfig, InventorySelectOption, PurchaseOrderDetailFormData } from "@/types/inventory/inventory";
import { emptyPurchaseOrderFormData, inventorySelectOptions, createPurchaseOrderDetail, createPurchaseOrderDetailCost, type PurchaseOrderFormDataExtended } from "@/services/inventory/inventory-service";
import { buildPurchaseOrderPayload, createPurchaseOrder, getPurchaseOrderById, submitPurchaseOrderToWorkflow, updatePurchaseOrder } from "@/services/inventory/purchase-order-service";
import { getProductById } from "@/services/inventory/product-service";
import { fetchBusinessPartnerOptions } from "@/services/inventory/business-partner-service";
import { fetchCostHeadOptions } from "@/services/inventory/cost-head-service";
import { fetchProductOptions } from "@/services/inventory/product-service";
import { fetchWarehouseOptions } from "@/services/inventory/warehouse-service";
import { fetchLetterOfCreditOptions } from "@/services/inventory/letter-of-credit-service";

type ManageMode = "create" | "edit" | "view";

type PurchaseOrderFormProps = {
  mode?: ManageMode;
  id?: string | null;
};

function formatVariantOptions(variants: any[]): InventorySelectOption[] {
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

export default function PurchaseOrderForm({ mode = "create", id = null }: PurchaseOrderFormProps) {
  const router = useRouter();

  const [formData, setFormData] = useState<PurchaseOrderFormDataExtended>(emptyPurchaseOrderFormData);
  const [loading, setLoading] = useState(mode === "edit" || mode === "view");
  const normalizedStatus = String(formData.status || "DRAFT").toUpperCase();
  const isEditableStatus = normalizedStatus === "DRAFT" || normalizedStatus === "REJECTED";
  const isLockedNonDraft =
    mode === "edit" &&
    !loading &&
    Boolean(formData.status) &&
    !isEditableStatus;
  const isViewMode = mode === "view" || isLockedNonDraft;
  const isEditMode = mode === "edit" && !isLockedNonDraft;
  const canSendToWorkflow =
    isEditableStatus ||
    (normalizedStatus === "SUBMITTED" && (!formData.workflowInstanceId || Number(formData.workflowInstanceId) <= 0));
  const [saving, setSaving] = useState(false);
  const [submittingWorkflow, setSubmittingWorkflow] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [variantsMap, setVariantsMap] = useState<Record<string, InventorySelectOption[]>>({});
  const [selectOptions, setSelectOptions] = useState({
    vendors: [] as InventorySelectOption[],
    warehouses: [] as InventorySelectOption[],
    products: [] as InventorySelectOption[],
    costHeads: [] as InventorySelectOption[],
    letterOfCredits: [] as (InventorySelectOption & { currency?: string; exchangeRate?: string | number; })[],
  });

  const pageTitle = useMemo(() => {
    if (isViewMode) return "View Purchase Order";
    if (isEditMode) return "Edit Purchase Order";
    return "Create New Purchase Order";
  }, [isEditMode, isViewMode]);

  const formSections = useMemo<Array<{ title: string; description?: string; fields: InventoryFieldConfig[]; }>>(() => [
    {
      title: "Purchase Order",
      description: "Create purchase order information.",
      fields: [
        { key: "poNo", label: "PO No", type: "text", required: true, readOnly: true, placeholder: "Auto-generated" },
        { key: "poDate", label: "PO Date", type: "date" },
        { key: "vendor", label: "Vendor", type: "select", searchable: true, options: selectOptions.vendors },
        { key: "warehouse", label: "Warehouse", type: "select", searchable: true, options: selectOptions.warehouses },
        { key: "isVatInclusive", label: "Prices are VAT Inclusive", type: "checkbox" },
        { key: "totalAmount", label: "Total Amount", type: "number", readOnly: true },
        { key: "taxAmount", label: "Tax Amount", type: "number", readOnly: true },
        { key: "discountAmount", label: "Discount Amount", type: "number" },
        { key: "remarks", label: "Remarks", type: "textarea", colSpan: "full" },
      ],
    },
  ], [selectOptions.vendors, selectOptions.warehouses]);


  useEffect(() => {
    let cancelled = false;

    async function loadSelectOptions() {
      const [vendors, warehouses, products, costHeads, lcs] = await Promise.allSettled([
        fetchBusinessPartnerOptions("VENDOR"),
        fetchWarehouseOptions(),
        fetchProductOptions(),
        fetchCostHeadOptions(),
        fetchLetterOfCreditOptions(),
      ]);

      if (cancelled) return;

      setSelectOptions((previous) => ({
        vendors: vendors.status === "fulfilled" ? vendors.value : previous.vendors,
        warehouses: warehouses.status === "fulfilled" ? warehouses.value : previous.warehouses,
        products: products.status === "fulfilled" ? products.value : previous.products,
        costHeads: costHeads.status === "fulfilled" ? costHeads.value : previous.costHeads,
        letterOfCredits: lcs.status === "fulfilled" ? lcs.value : previous.letterOfCredits,
      }));
    }

    loadSelectOptions().catch((error) => {
      console.error("Failed to load purchase order dropdown options:", error);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadPurchaseOrder() {
      if (!id || (mode !== "edit" && mode !== "view")) {
        setFormData(emptyPurchaseOrderFormData);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setErrorMessage("");
        const record = await getPurchaseOrderById(id);

        if (!cancelled) {
          setFormData(record);

          const productIds = Array.from(
            new Set((record.details || []).map((d) => String(d.product)).filter(Boolean))
          );

          if (productIds.length > 0) {
            const variantEntries = await Promise.allSettled(
              productIds.map(async (productId) => {
                const prod = await getProductById(productId);
                return {
                  productId,
                  options: prod?.variants && prod.variants.length > 0 ? formatVariantOptions(prod.variants) : [],
                };
              })
            );

            if (!cancelled) {
              const newVariantsMap: Record<string, InventorySelectOption[]> = {};
              for (const result of variantEntries) {
                if (result.status === "fulfilled") {
                  newVariantsMap[result.value.productId] = result.value.options;
                }
              }
              setVariantsMap((prev) => ({ ...prev, ...newVariantsMap }));
            }
          }
        }
      } catch (error) {
        console.error("Failed to load purchase order:", error);

        if (!cancelled) {
          setErrorMessage(error instanceof Error ? error.message : "Failed to load purchase order.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadPurchaseOrder();

    return () => {
      cancelled = true;
    };
  }, [id, mode]);

  // Auto-calculation for VAT, VDS, TDS, and Totals
  useEffect(() => {
    setFormData((prev) => {
      let subTotal = 0;
      let totalTaxImpact = 0;

      const newDetails = prev.details.map((detail) => {
        let rawPrice = parseFloat(detail.unitPrice) || 0;
        const qty = parseFloat(detail.orderedQty) || 0;

        let exclusivePrice = rawPrice;
        let vatAmount = 0;
        let vdsAmount = 0;
        let tdsAmount = 0;

        const vatRate = parseFloat(detail.vatRate || "0") / 100;
        const vdsRate = parseFloat(detail.vdsRate || "0") / 100;
        const tdsRate = parseFloat(detail.tdsRate || "0") / 100;

        if (prev.isVatInclusive) {
          vatAmount = rawPrice * (vatRate / (1 + vatRate));
          exclusivePrice = rawPrice - vatAmount;
        } else {
          vatAmount = rawPrice * vatRate;
        }

        vdsAmount = vatAmount * vdsRate;
        tdsAmount = exclusivePrice * tdsRate;

        const lineDiscountAmount = parseFloat(detail.lineDiscountAmount || "0");
        const lineTotal = (rawPrice * qty) - lineDiscountAmount;
        subTotal += lineTotal;
        totalTaxImpact += (vatAmount - vdsAmount - tdsAmount) * qty;

        return { ...detail, totalPrice: lineTotal.toFixed(2) };
      });

      const discountAmount = parseFloat(prev.discountAmount) || 0;

      let taxAmountStr = totalTaxImpact.toFixed(2);
      let calculatedTotal = subTotal + totalTaxImpact - discountAmount;

      if (prev.isVatInclusive) {
        // If inclusive, subTotal is already gross. 
        // Deduct only VDS and TDS from the supplier payment.
        let totalDeductions = 0;
        newDetails.forEach(d => {
          const qty = parseFloat(d.orderedQty) || 0;
          const rawPrice = parseFloat(d.unitPrice) || 0;
          const vatRate = parseFloat(d.vatRate || "0") / 100;
          const vdsRate = parseFloat(d.vdsRate || "0") / 100;
          const tdsRate = parseFloat(d.tdsRate || "0") / 100;

          const vatAmt = rawPrice * (vatRate / (1 + vatRate));
          const excPrice = rawPrice - vatAmt;

          totalDeductions += (vatAmt * vdsRate + excPrice * tdsRate) * qty;
        });

        taxAmountStr = (-totalDeductions).toFixed(2);
        calculatedTotal = subTotal - totalDeductions - discountAmount;
      }

      const newTotalStr = calculatedTotal.toFixed(2);

      if (prev.taxAmount !== taxAmountStr || prev.totalAmount !== newTotalStr || JSON.stringify(prev.details) !== JSON.stringify(newDetails)) {
        return {
          ...prev,
          details: newDetails,
          taxAmount: taxAmountStr,
          totalAmount: newTotalStr
        };
      }
      return prev;
    });
  }, [formData.details, formData.isVatInclusive, formData.discountAmount]);

  const updateForm = <K extends keyof PurchaseOrderFormDataExtended>(key: K, value: PurchaseOrderFormDataExtended[K]) => {
    setFormData((previous) => {
      const updated = { ...previous, [key]: value };

      // Auto-fill currency and exchange rate when LC is selected
      if (key === "letterOfCredit" && value) {
        const selectedLc = selectOptions.letterOfCredits.find(lc => lc.value === String(value));
        if (selectedLc) {
          if (selectedLc.currency) updated.currency = selectedLc.currency;
          if (selectedLc.exchangeRate) updated.exchangeRate = String(selectedLc.exchangeRate);
        }
      }

      return updated;
    });
  };

  const buildPayloadFromForm = () => {
    const vatCostHead = selectOptions.costHeads.find(ch => ch.label.toUpperCase().includes('VAT'))?.value;
    const vdsCostHead = selectOptions.costHeads.find(ch => ch.label.toUpperCase().includes('VDS'))?.value;
    const tdsCostHead = selectOptions.costHeads.find(ch => ch.label.toUpperCase().includes('TDS'))?.value;
    const discountCostHead = selectOptions.costHeads.find(ch => ch.label.toUpperCase().includes('DISCOUNT'))?.value;

    const augmentedFormData = {
      ...formData, details: formData.details.map(detail => {
        const rawPrice = parseFloat(detail.unitPrice) || 0;
        const lineDiscountAmt = parseFloat(detail.lineDiscountAmount || "0");

        let exclusivePrice = rawPrice;
        let vatAmount = 0;
        let vdsAmount = 0;
        let tdsAmount = 0;

        const vatRate = parseFloat(detail.vatRate || "0") / 100;
        const vdsRate = parseFloat(detail.vdsRate || "0") / 100;
        const tdsRate = parseFloat(detail.tdsRate || "0") / 100;

        if (formData.isVatInclusive) {
          vatAmount = rawPrice * (vatRate / (1 + vatRate));
          exclusivePrice = rawPrice - vatAmount;
        } else {
          vatAmount = rawPrice * vatRate;
        }

        vdsAmount = vatAmount * vdsRate;
        tdsAmount = exclusivePrice * tdsRate;

        const generatedCosts = [];

        if (lineDiscountAmt > 0 && discountCostHead) {
          generatedCosts.push({
            id: Date.now() + Math.random(),
            costHead: String(discountCostHead),
            amount: (-lineDiscountAmt).toFixed(2),
            includedInInventoryCost: true
          });
        }

        if (vatAmount > 0 && vatCostHead) {
          generatedCosts.push({
            id: Date.now() + Math.random(),
            costHead: String(vatCostHead),
            amount: vatAmount.toFixed(2),
            includedInInventoryCost: false
          });
        }
        if (vdsAmount > 0 && vdsCostHead) {
          generatedCosts.push({
            id: Date.now() + Math.random(),
            costHead: String(vdsCostHead),
            amount: (-vdsAmount).toFixed(2),
            includedInInventoryCost: false
          });
        }
        if (tdsAmount > 0 && tdsCostHead) {
          generatedCosts.push({
            id: Date.now() + Math.random(),
            costHead: String(tdsCostHead),
            amount: (-tdsAmount).toFixed(2),
            includedInInventoryCost: false
          });
        }

        return {
          ...detail,
          unitPrice: formData.isVatInclusive ? exclusivePrice.toFixed(2) : detail.unitPrice,
          costs: [...detail.costs, ...generatedCosts]
        };
      })
    };

    return buildPurchaseOrderPayload(augmentedFormData);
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
      setSuccessMessage("");

      const payload = buildPayloadFromForm();

      if (isEditMode && id) {
        await updatePurchaseOrder(id, payload);
      } else {
        await createPurchaseOrder(payload);
      }

      router.push("/inventory/purchaseorder");
      router.refresh();
    } catch (error) {
      console.error(isEditMode ? "Failed to update purchase order:" : "Failed to create purchase order:", error);
      setErrorMessage(
        error instanceof Error
          ? error.message
          : isEditMode
            ? "Failed to update purchase order."
            : "Failed to create purchase order.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitForApproval = async () => {
    try {
      setSubmittingWorkflow(true);
      setErrorMessage("");
      setSuccessMessage("");

      let targetId: string | number | null = id;

      if (!isViewMode) {
        const payload = buildPayloadFromForm();
        if (isEditMode && id) {
          await updatePurchaseOrder(id, payload);
        } else {
          const created = (await createPurchaseOrder(payload)) as { id?: number | string } | undefined;
          targetId = created?.id ?? null;
        }
      }

      if (!targetId) {
        throw new Error("Could not determine Purchase Order ID to submit for workflow approval.");
      }

      const submitted = await submitPurchaseOrderToWorkflow(targetId);
      const reloaded = await getPurchaseOrderById(targetId);
      setFormData(reloaded);
      setSuccessMessage(
        `Purchase Order ${submitted.poNo || reloaded.poNo || targetId} submitted to workflow${
          submitted.workflowInstanceId ? ` (Instance #${submitted.workflowInstanceId})` : ""
        } for approval.`,
      );

      if (mode === "create") {
        router.push("/inventory/purchaseorder");
        router.refresh();
      }
    } catch (error) {
      console.error("Failed to submit purchase order to workflow:", error);
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to submit purchase order to workflow.",
      );
    } finally {
      setSubmittingWorkflow(false);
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
            Loading purchase order...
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
          <p className="text-xs font-medium text-slate-500">Manage purchase order header, details and landed costs.</p>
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

          {canSendToWorkflow && (
            <button
              type="button"
              disabled={saving || submittingWorkflow}
              onClick={handleSubmitForApproval}
              className="flex items-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50 px-5 py-2 text-xs font-bold uppercase text-indigo-700 transition-all hover:bg-indigo-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-70 hover:cursor-pointer"
            >
              <Send size={15} />
              {submittingWorkflow
                ? "Submitting..."
                : mode === "create"
                  ? "Save & Send to Workflow"
                  : normalizedStatus === "REJECTED"
                    ? "Resubmit to Workflow"
                    : "Send to Workflow"}
            </button>
          )}

          {!isViewMode && (
            <button
              type="submit"
              disabled={saving || submittingWorkflow}
              className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700 disabled:cursor-not-allowed hover:cursor-pointer disabled:opacity-70"
            >
              <Save size={16} />
              {saving ? "Saving..." : isEditMode ? "Update Draft" : "Save Draft"}
            </button>
          )}
        </div>
      </div>

      {errorMessage && (
        <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
          {errorMessage}
        </div>
      )}

      {successMessage && (
        <div className="mb-6 flex items-center justify-between rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
          <span>{successMessage}</span>
          <button
            type="button"
            onClick={() => router.push("/workflow")}
            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1 text-xs font-bold uppercase text-white transition-all hover:bg-emerald-700 hover:cursor-pointer"
          >
            Open Workflow Inbox
            <ExternalLink size={12} />
          </button>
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

          {formData.orderType === "IMPORT" && (
            <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
              <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
                <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
                  <Package size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Import Details</h3>
                  <p className="text-xs text-slate-500">LC and currency information for import orders.</p>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div>
                  <label className="mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500">Letter of Credit</label>
                  <SearchableSelect
                    disabled={isViewMode || saving}
                    value={formData.letterOfCredit ?? ""}
                    onChange={(e) => updateForm("letterOfCredit", e.target.value)}
                    className="w-full appearance-none rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500"
                  >
                    <option value="" disabled>Select Letter of Credit</option>
                    {selectOptions.letterOfCredits.map(lc => (
                      <option key={lc.value} value={lc.value}>
                        {lc.label} {lc.currency ? `(${lc.currency})` : ""}
                      </option>
                    ))}
                  </SearchableSelect>
                </div>
                <div>
                  <label className="mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500">Currency</label>
                  <input
                    disabled={isViewMode || saving}
                    value={formData.currency ?? ""}
                    onChange={(e) => updateForm("currency", e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500"
                  />
                </div>
                <div>
                  <label className="mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500">Exchange Rate</label>
                  <input
                    type="number"
                    step="0.01"
                    disabled={isViewMode || saving}
                    value={formData.exchangeRate ?? ""}
                    onChange={(e) => updateForm("exchangeRate", e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500"
                  />
                </div>
              </div>
            </div>
          )}

          <PurchaseOrderDetailsSection
            variantsMap={variantsMap}
            setVariantsMap={setVariantsMap}
            details={formData.details}
            disabled={isViewMode || saving}
            productOptions={selectOptions.products}
            costHeadOptions={selectOptions.costHeads}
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
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-500">Status</label>
                <input
                  type="text"
                  readOnly
                  disabled
                  value={
                    inventorySelectOptions.poStatus.find((o) => o.value === (formData.status || "DRAFT"))?.label ||
                    formData.status ||
                    "DRAFT"
                  }
                  className="w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-700 outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-500">Order Type</label>
                <select disabled={isViewMode || saving} className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-accent-blue" value={formData.orderType} onChange={(e) => updateForm("orderType", e.target.value)}>
                  <option value="">Select Order Type</option>
                  {inventorySelectOptions.orderTypes.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-500">Expected Delivery</label>
                <input type="date" disabled={isViewMode || saving} className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-accent-blue" value={formData.expectedDeliveryDate} onChange={(e) => updateForm("expectedDeliveryDate", e.target.value)} />
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Workflow Approval</span>
                  {Number(formData.workflowInstanceId) > 0 ? (
                    <span className="rounded-md bg-blue-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-blue-700">
                      Instance #{formData.workflowInstanceId}
                    </span>
                  ) : (
                    <span className="text-[11px] font-medium text-slate-400">Not submitted</span>
                  )}
                </div>
                <p className="mt-1.5 text-xs text-slate-500">
                  {normalizedStatus === "SUBMITTED"
                    ? "Pending approval in Workflow Inbox."
                    : normalizedStatus === "APPROVED" || normalizedStatus === "PARTIAL_RECEIVED" || normalizedStatus === "CLOSED"
                      ? "This purchase order has been approved."
                      : normalizedStatus === "REJECTED"
                        ? "Rejected in workflow. Update and resubmit for approval."
                        : "Submit this purchase order to start the PO_APPROVAL workflow."}
                </p>
                {Number(formData.workflowInstanceId) > 0 && (
                  <button
                    type="button"
                    onClick={() => router.push("/workflow")}
                    className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-accent-blue hover:underline hover:cursor-pointer"
                  >
                    Go to Workflow Inbox
                    <ExternalLink size={12} />
                  </button>
                )}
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
          readOnly={field.readOnly}
          value={String(value ?? "")}
          onChange={(event) => onChange(event.target.value)}
          placeholder={field.placeholder ?? `Enter ${field.label.toLowerCase()}`}
          rows={4}
          className={`${inputClasses} ${field.readOnly ? 'bg-slate-50 cursor-not-allowed' : ''}`}
        />
      ) : (
        <input
          type={field.type}
          disabled={disabled}
          readOnly={field.readOnly}
          value={String(value ?? "")}
          onChange={(event) => onChange(event.target.value)}
          placeholder={field.placeholder ?? `Enter ${field.label.toLowerCase()}`}
          className={`${inputClasses} ${field.readOnly ? 'bg-slate-50 cursor-not-allowed' : ''}`}
        />
      )}
    </div>
  );
}

function PurchaseOrderDetailsSection({
  details,
  variantsMap,
  setVariantsMap,
  disabled,
  productOptions,
  costHeadOptions,
  onChange,
}: {
  details: PurchaseOrderDetailFormData[];
  variantsMap: Record<string, InventorySelectOption[]>;
  setVariantsMap: React.Dispatch<React.SetStateAction<Record<string, InventorySelectOption[]>>>;
  disabled: boolean;
  productOptions: InventorySelectOption[];
  costHeadOptions: InventorySelectOption[];
  onChange: (details: PurchaseOrderDetailFormData[]) => void;
}) {
  const addDetail = () => onChange([...details, createPurchaseOrderDetail(Date.now())]);
  const updateDetail = async (index: number, patch: Partial<PurchaseOrderDetailFormData>) => {
    const updatedDetails = details.map((detail, current) => (current === index ? { ...detail, ...patch } : detail));
    if (patch.product) {
      updatedDetails[index].variant = "";
      updatedDetails[index].variantId = "";
      try {
        const prod = await getProductById(patch.product);
        if (prod.variants && prod.variants.length > 0) {
          setVariantsMap(prev => ({
            ...prev,
            [String(patch.product)]: formatVariantOptions(prod.variants)
          }));
        } else {
          setVariantsMap(prev => ({ ...prev, [String(patch.product)]: [] }));
        }
      } catch (e) {
        console.error("Failed to load product variants", e);
      }
    }
    onChange(updatedDetails);
  };
  const removeDetail = (index: number) => onChange(details.filter((_, current) => current !== index));

  return (
    <DynamicCard title="Purchase Order Details" onAdd={disabled ? undefined : addDetail}>
      {details.map((detail, index) => (
        <div key={detail.id} className="rounded-2xl border border-slate-100 bg-slate-50/40 p-5">
          <div className="mb-5 flex items-center justify-between">
            <h4 className="text-xs font-black uppercase tracking-tight text-slate-700">Detail Line {index + 1}</h4>
            {!disabled && details.length > 1 && (
              <button type="button" onClick={() => removeDetail(index)} className="erp-delete-icon-button">
                <Trash2 size={16} />
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <SmallSelect
              label="Product" value={detail.product}
              options={productOptions}
              disabled={disabled} onChange={(value) => updateDetail(index, { product: value })}
            />
            {(variantsMap[String(detail.product)] && variantsMap[String(detail.product)].length > 0) && (
              <SmallSelect
                label="Variant"
                value={detail.variant || detail.variantId || ""}
                options={variantsMap[String(detail.product)]}
                disabled={disabled}
                onChange={(value) => updateDetail(index, { variant: value, variantId: value })}
              />
            )}
            <SmallInput
              label="Ordered Qty" value={detail.orderedQty}
              disabled={disabled} onChange={(value) => updateDetail(index, { orderedQty: value })}
            />
            <SmallInput
              label="Received Qty" value={detail.receivedQty} readOnly={true}
              disabled={disabled} onChange={(value) => updateDetail(index, { receivedQty: value })}
            />
            <SmallInput
              label="Returned Qty" value={detail.returnedQty} readOnly={true}
              disabled={disabled} onChange={(value) => updateDetail(index, { returnedQty: value })}
            />
            <SmallInput
              label="Unit Price" value={detail.unitPrice}
              disabled={disabled} onChange={(value) => updateDetail(index, { unitPrice: value })}
            />
            <SmallInput
              label="Total Price" value={detail.totalPrice} readOnly={true}
              disabled={disabled} onChange={(value) => updateDetail(index, { totalPrice: value })}
            />
            <SmallInput
              label="VAT (%)" value={detail.vatRate || ""}
              disabled={disabled} onChange={(value) => updateDetail(index, { vatRate: value })}
            />
            <SmallInput
              label="VDS (%)" value={detail.vdsRate || ""}
              disabled={disabled} onChange={(value) => updateDetail(index, { vdsRate: value })}
            />
            <SmallInput
              label="TDS (%)" value={detail.tdsRate || ""}
              disabled={disabled} onChange={(value) => updateDetail(index, { tdsRate: value })}
            />
            <SmallInput
              label="Discount (Amt)" value={detail.lineDiscountAmount || ""}
              disabled={disabled} onChange={(value) => updateDetail(index, { lineDiscountAmount: value })}
            />
          </div>
          <PurchaseOrderCosts costs={detail.costs} disabled={disabled} costHeadOptions={costHeadOptions} onChange={(costs) => updateDetail(index, { costs })} />
        </div>
      ))}
    </DynamicCard>
  );
}

function PurchaseOrderCosts({
  costs,
  disabled,
  costHeadOptions,
  onChange,
}: {
  costs: PurchaseOrderDetailFormData["costs"];
  disabled: boolean;
  costHeadOptions: InventorySelectOption[];
  onChange: (costs: PurchaseOrderDetailFormData["costs"]) => void;
}) {
  const addCost = () => onChange([...costs, createPurchaseOrderDetailCost(Date.now())]);
  const updateCost = (index: number, patch: Partial<PurchaseOrderDetailFormData["costs"][number]>) => {
    onChange(costs.map((cost, current) => (current === index ? { ...cost, ...patch } : cost)));
  };
  const removeCost = (index: number) => {
    onChange(costs.filter((_, current) => current !== index));
  };

  return (
    <div className="mt-5 rounded-2xl border border-blue-100 bg-white p-4">
      <div className="mb-4 flex items-center justify-between border-b border-slate-50 pb-3">
        <div>
          <h5 className="text-[11px] font-black uppercase tracking-widest text-slate-600">Detail Costs</h5>
          <p className="mt-0.5 text-[11px] text-slate-400">Add or remove cost rows for this purchase order line.</p>
        </div>
        {!disabled && (
          <button
            type="button"
            onClick={addCost}
            className="flex items-center gap-1.5 rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-bold uppercase text-accent-blue transition-colors hover:bg-blue-100 hover:cursor-pointer"
          >
            <Plus size={14} /> Add Cost
          </button>
        )}
      </div>

      {costs.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 px-4 py-6 text-center text-xs font-medium text-slate-400">
          No cost rows added for this detail line.
        </div>
      ) : (
        <div className="space-y-3">
          {costs.map((cost, index) => (
            <div
              key={cost.id}
              className="grid grid-cols-1 items-end gap-3 rounded-xl border border-slate-100 bg-slate-50/40 p-3 md:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)_minmax(0,1fr)_auto]"
            >
              <SmallSelect
                label="Cost Head"
                value={cost.costHead}
                options={costHeadOptions}
                disabled={disabled}
                onChange={(value) => updateCost(index, { costHead: value })}
              />
              <SmallInput
                label="Amount"
                value={cost.amount}
                disabled={disabled}
                onChange={(value) => updateCost(index, { amount: value })}
              />
              <label className="flex min-h-[38px] items-center justify-between rounded-xl border border-slate-100 bg-white px-3 py-2">
                <span className="text-xs font-bold text-slate-600">Inventory Cost</span>
                <input
                  type="checkbox"
                  disabled={disabled}
                  checked={cost.includedInInventoryCost}
                  onChange={(event) => updateCost(index, { includedInInventoryCost: event.target.checked })}
                  className="h-4 w-4 accent-accent-blue disabled:cursor-not-allowed"
                />
              </label>
              {!disabled && (
                <button
                  type="button"
                  onClick={() => removeCost(index)}
                  aria-label={`Delete cost row ${index + 1}`}
                  title="Delete cost row"
                  className="erp-delete-icon-button"
                >
                  <Trash2 size={16} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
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

function SmallInput({ label, value, disabled, readOnly, onChange }: { label: string; value: string; disabled: boolean; readOnly?: boolean; onChange: (value: string) => void; }) {
  return (
    <div>
      <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500">{label}</label>
      <input readOnly={readOnly} disabled={disabled} value={value} onChange={(event) => onChange(event.target.value)} className={`w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-accent-blue disabled:bg-slate-50 ${readOnly ? 'bg-slate-50 cursor-not-allowed' : ''}`} />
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

