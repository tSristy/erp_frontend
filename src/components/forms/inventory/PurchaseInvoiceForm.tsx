"use client";
import SearchableSelect from "@/components/ui/SearchableSelect";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Package, Save, Send, Undo2, XCircle } from "lucide-react";
import type { InventoryFieldConfig, InventorySelectOption } from "@/types/inventory/inventory";
import type { PurchaseInvoiceFormData } from "@/types/inventory/purchase-invoice";
import { buildPurchaseInvoicePayload, createPurchaseInvoice, emptyPurchaseInvoiceFormData, getPurchaseInvoiceById, postPurchaseInvoice, updatePurchaseInvoice, updatePurchaseInvoiceStatus } from "@/services/inventory/purchase-invoice-service";
import { fetchBusinessPartnerOptions } from "@/services/inventory/business-partner-service";
import { fetchGoodsReceiptOptions, getGoodsReceiptById } from "@/services/inventory/goods-receipt-service";
import { fetchPurchaseOrderOptions } from "@/services/inventory/purchase-order-service";
import { fetchCostHeadOptionsWithMeta } from "@/services/inventory/cost-head-service";
import { fetchProductOptions, getProductById } from "@/services/inventory/product-service";
import PurchaseCostsSection from "@/components/inventory/PurchaseCostsSection";
import {
  calculatePurchaseDocumentTotals,
  type CostHeadOptionMeta,
  type PurchaseCostFormData,
} from "@/utils/purchase-costs";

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
  const [isPosting, setIsPosting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [selectOptions, setSelectOptions] = useState<{
    vendors: InventorySelectOption[];
    purchaseOrders: InventorySelectOption[];
    goodsReceipts: InventorySelectOption[];
    products: InventorySelectOption[];
    costHeads: CostHeadOptionMeta[];
  }>({
    vendors: [],
    purchaseOrders: [],
    goodsReceipts: [],
    products: [],
    costHeads: [],
  });
  const [variantsMap, setVariantsMap] = useState<Record<string, { value: string; label: string; }[]>>({});

  useEffect(() => {
    let cancelled = false;

    async function loadSelectOptions() {
      const [vendors, purchaseOrders, goodsReceipts, products, costHeads] = await Promise.allSettled([
        fetchBusinessPartnerOptions(),
        fetchPurchaseOrderOptions({ excludeDraft: true }),
        fetchGoodsReceiptOptions({ uninvoiced: true }),
        fetchProductOptions(),
        fetchCostHeadOptionsWithMeta(),
      ]);

      if (cancelled) return;

      setSelectOptions((previous) => ({
        vendors: vendors.status === "fulfilled" ? vendors.value : previous.vendors,
        purchaseOrders: purchaseOrders.status === "fulfilled" ? purchaseOrders.value : previous.purchaseOrders,
        goodsReceipts: goodsReceipts.status === "fulfilled" ? goodsReceipts.value : previous.goodsReceipts,
        products: products.status === "fulfilled" ? products.value : previous.products,
        costHeads: costHeads.status === "fulfilled" ? costHeads.value : previous.costHeads,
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

          // Ensure the loaded GRNs and PO are injected into the select options if they are missing
          setSelectOptions(prev => {
            const newOptions = { ...prev };
            const allGrnIds = Array.from(
              new Set([
                ...(record.goodsReceiptIds || []),
                ...(record.goodsReceiptId ? [record.goodsReceiptId] : []),
              ].filter(Boolean)),
            );
            const splitGrnNos = (record.grnNo || "")
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean);

            allGrnIds.forEach((grnId, idx) => {
              if (!newOptions.goodsReceipts.find((g) => g.value === grnId)) {
                const detailGrnNo = record.details?.find((d) => d.goodsReceiptId === grnId)?.grnNo;
                const fallbackLabel = detailGrnNo || splitGrnNos[idx] || (allGrnIds.length === 1 ? record.grnNo : "") || `GRN #${grnId}`;
                newOptions.goodsReceipts = [
                  ...newOptions.goodsReceipts,
                  {
                    value: grnId,
                    label: fallbackLabel,
                    vendorId: record.vendorId,
                    purchaseOrderId: record.purchaseOrderId,
                  },
                ];
              }
            });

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
    return selectOptions.goodsReceipts.filter((grn) => {
      if (formData.vendorId && grn.vendorId && grn.vendorId !== formData.vendorId) {
        return false;
      }
      if (formData.purchaseOrderId && grn.purchaseOrderId && grn.purchaseOrderId !== formData.purchaseOrderId) {
        return false;
      }
      return true;
    });
  }, [formData.vendorId, formData.purchaseOrderId, selectOptions.goodsReceipts]);

  const selectedGrnIds = useMemo(
    () =>
      Array.from(
        new Set(
          [
            ...(formData.goodsReceiptIds || []),
            ...(formData.goodsReceiptId ? [formData.goodsReceiptId] : []),
          ].filter(Boolean),
        ),
      ),
    [formData.goodsReceiptIds, formData.goodsReceiptId],
  );

  const loadGrnLinesAndAppend = async (grnIdsToLoad: string[]) => {
    const uniqueGrnIds = Array.from(new Set(grnIdsToLoad.filter(Boolean)));
    if (uniqueGrnIds.length === 0) return;

    try {
      setErrorMessage("");
      const grnResults = await Promise.all(
        uniqueGrnIds.map(async (grnId) => {
          const selectedOpt = selectOptions.goodsReceipts.find((o) => o.value === grnId);
          const grnData = await getGoodsReceiptById(grnId);
          return { grnId, selectedOpt, grnData };
        }),
      );

      const poIdsToFetch = Array.from(
        new Set(
          grnResults
            .map((r) => r.grnData.purchaseOrderId || r.selectedOpt?.purchaseOrderId)
            .filter((v): v is string => Boolean(v)),
        ),
      );

      const poDetailsByPoId: Record<string, any[]> = {};
      const poCostsByPoId: Record<string, PurchaseCostFormData[]> = {};
      if (poIdsToFetch.length > 0) {
        try {
          const { getPurchaseOrderById } = await import("@/services/inventory/purchase-order-service");
          await Promise.all(
            poIdsToFetch.map(async (poId) => {
              const poData = await getPurchaseOrderById(poId);
              poDetailsByPoId[poId] = poData?.details || [];
              poCostsByPoId[poId] = poData?.costs || [];
            }),
          );
        } catch (e) {
          console.error("Failed to load PO details for GRN fallback:", e);
        }
      }

      const newLines: import("@/types/inventory/purchase-invoice").PurchaseInvoiceDetailFormData[] = [];
      let inferredVendorId = "";
      let inferredPoId = "";
      let inheritedPoCosts: PurchaseCostFormData[] = [];

      grnResults.forEach(({ grnId, selectedOpt, grnData }, grnIdx) => {
        const resolvedGrnNo = grnData.grnNo || selectedOpt?.label || `GRN #${grnId}`;
        const poId = grnData.purchaseOrderId || selectedOpt?.purchaseOrderId || "";
        const poDetails = poId ? poDetailsByPoId[poId] || [] : [];
        if (inheritedPoCosts.length === 0 && poId && poCostsByPoId[poId]?.length) {
          inheritedPoCosts = poCostsByPoId[poId].map((c, idx) => ({
            ...c,
            id: `po-cost-${Date.now()}-${idx}`,
          }));
        }

        if (!inferredVendorId && (grnData.vendorId || selectedOpt?.vendorId)) {
          inferredVendorId = String(grnData.vendorId || selectedOpt?.vendorId);
        }
        if (!inferredPoId && poId) {
          inferredPoId = String(poId);
        }

        (grnData.details || []).forEach((detail, lineIdx) => {
          const quantity = detail.quantity || "0";
          const poMatch = poDetails.find(
            (p: any) => String(p.product ?? p.productId) === String(detail.productId),
          );
          const hasGrnUnitCost = Boolean(detail.unitCost && Number.parseFloat(detail.unitCost) > 0);
          const unitPrice = hasGrnUnitCost
            ? detail.unitCost
            : String(poMatch?.unitPrice || detail.unitCost || "0");
          // GRN unitCost is already net of line discount; only carry PO line discount if falling back to raw PO unitPrice
          const discountAmount = hasGrnUnitCost ? "0" : String(poMatch?.discountAmount || "0");
          const rawVariant =
            detail.variant ||
            detail.variantId ||
            poMatch?.variant ||
            poMatch?.variantId ||
            "";
          const variantId = rawVariant ? String(rawVariant) : "";
          const lineNet = Math.max(
            0,
            (Number.parseFloat(quantity) || 0) * (Number.parseFloat(unitPrice) || 0) -
              (Number.parseFloat(discountAmount) || 0),
          );

          newLines.push({
            id: `${grnId}-${detail.id || lineIdx}-${Date.now() + grnIdx * 100 + lineIdx}`,
            product: detail.productId ? String(detail.productId) : "",
            variant: variantId,
            variantId,
            quantity,
            unitPrice,
            discountAmount,
            lineTotal: lineNet.toFixed(2),
            goodsReceiptId: grnId,
            goodsReceiptDetailId: detail.id ? String(detail.id) : undefined,
            grnNo: resolvedGrnNo,
          });
        });
      });

      const productIds = newLines.map((d) => String(d.product)).filter(Boolean);
      await loadVariantsForProducts(productIds);

      setFormData((previous) => {
        const updatedGrnIds = Array.from(
          new Set([...(previous.goodsReceiptIds || []), ...uniqueGrnIds]),
        );
        // Keep manual lines or lines from previously selected GRNs not in uniqueGrnIds
        const existingLines = previous.details.filter(
          (line) =>
            Boolean(line.product) &&
            line.goodsReceiptId &&
            !uniqueGrnIds.includes(String(line.goodsReceiptId)),
        );
        return {
          ...previous,
          vendorId: previous.vendorId || inferredVendorId,
          purchaseOrderId: previous.purchaseOrderId || inferredPoId,
          goodsReceiptId: updatedGrnIds[0] || "",
          goodsReceiptIds: updatedGrnIds,
          details: [...existingLines, ...newLines],
          costs:
            (previous.costs || []).length > 0
              ? previous.costs
              : inheritedPoCosts,
        };
      });
    } catch (error) {
      console.error("Failed to load Goods Receipt data for purchase invoice:", error);
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to load Goods Receipt data.",
      );
    }
  };

  const handleAddGoodsReceipt = async (grnId: string) => {
    if (!grnId || selectedGrnIds.includes(grnId)) return;
    await loadGrnLinesAndAppend([grnId]);
  };

  const handleAddAllMatchingGoodsReceipts = async () => {
    const unselectedIds = filteredGoodsReceipts
      .map((g) => g.value)
      .filter((val) => !selectedGrnIds.includes(val));
    if (unselectedIds.length === 0) return;
    await loadGrnLinesAndAppend(unselectedIds);
  };

  const handleRemoveGoodsReceipt = (grnIdToRemove: string) => {
    setFormData((previous) => {
      const nextGrnIds = (previous.goodsReceiptIds || []).filter((id) => id !== grnIdToRemove);
      const nextDetails = previous.details.filter(
        (detail) => String(detail.goodsReceiptId || "") !== String(grnIdToRemove),
      );
      return {
        ...previous,
        goodsReceiptId: nextGrnIds[0] || "",
        goodsReceiptIds: nextGrnIds,
        details: nextDetails,
      };
    });
  };

  useEffect(() => {
    if (
      isEditMode ||
      isViewMode ||
      selectedGrnIds.length > 0 ||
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
          const discountAmount = String(detail.discountAmount || "0");
          const variantId = String(detail.variant || detail.variantId || "");
          const lineNet = Math.max(
            0,
            (Number.parseFloat(quantity) || 0) * (Number.parseFloat(unitPrice) || 0) -
              (Number.parseFloat(discountAmount) || 0),
          );

          return {
            id: Date.now() + index,
            product: String(detail.product || ""),
            variant: variantId,
            variantId: variantId,
            quantity,
            unitPrice,
            discountAmount,
            lineTotal: lineNet.toFixed(2),
          };
        });

        const inheritedCosts: PurchaseCostFormData[] = (poData.costs || []).map((c, idx) => ({
          ...c,
          id: `po-cost-${Date.now()}-${idx}`,
        }));

        const productIds = details.map((d: any) => String(d.product)).filter(Boolean);
        await loadVariantsForProducts(productIds);

        if (cancelled) return;

        setFormData((previous) => ({
          ...previous,
          vendorId: previous.vendorId || (poData.vendor ? String(poData.vendor) : ""),
          discountAmount: previous.discountAmount && Number(previous.discountAmount) > 0 ? previous.discountAmount : String(poData.discountAmount || "0"),
          details,
          costs: (previous.costs || []).length > 0 ? previous.costs : inheritedCosts,
        }));
      } catch (error) {
        console.error("Failed to load Purchase Order details:", error);
      }
    }

    loadPurchaseOrderSource();

    return () => {
      cancelled = true;
    };
  }, [selectedGrnIds.length, formData.purchaseOrderId, isEditMode, isViewMode]);

  const costSummary = useMemo(() => {
    const lineNetTotals = (formData.details || []).map((d) => {
      const q = parseFloat(d.quantity) || 0;
      const p = parseFloat(d.unitPrice) || 0;
      const disc = Math.max(0, parseFloat(d.discountAmount || "0") || 0);
      return Math.max(0, q * p - disc);
    });
    const headerDiscount = Math.max(0, parseFloat(formData.discountAmount || "0") || 0);
    return calculatePurchaseDocumentTotals(
      lineNetTotals,
      headerDiscount,
      formData.costs || [],
      selectOptions.costHeads,
      formData.vendorId,
    );
  }, [formData.details, formData.discountAmount, formData.costs, selectOptions.costHeads, formData.vendorId]);

  useEffect(() => {
    setFormData((prev) => {
      const newDetails = prev.details.map((detail) => {
        const q = parseFloat(detail.quantity) || 0;
        const p = parseFloat(detail.unitPrice) || 0;
        const disc = Math.max(0, parseFloat(detail.discountAmount || "0") || 0);
        const lineTotal = Math.max(0, q * p - disc);
        return { ...detail, lineTotal: lineTotal.toFixed(2) };
      });

      const lineNetTotals = newDetails.map((d) => parseFloat(d.lineTotal) || 0);
      const headerDiscount = Math.max(0, parseFloat(prev.discountAmount || "0") || 0);
      const hasCosts = (prev.costs || []).length > 0;

      if (hasCosts) {
        const calc = calculatePurchaseDocumentTotals(
          lineNetTotals,
          headerDiscount,
          prev.costs || [],
          selectOptions.costHeads,
          prev.vendorId,
        );
        const nextSubTotal = calc.goodsVatExclusiveBase.toFixed(2);
        const nextVat = calc.totalVat.toFixed(2);
        const nextTotal = calc.totalAmount.toFixed(2);
        const nextVds = calc.vdsAmount.toFixed(2);
        const nextTds = calc.tdsAmount.toFixed(2);
        const nextNetPayable = calc.netPayableAmount.toFixed(2);

        if (
          prev.subTotal !== nextSubTotal ||
          prev.vatTotal !== nextVat ||
          prev.totalAmount !== nextTotal ||
          prev.vdsAmount !== nextVds ||
          prev.tdsAmount !== nextTds ||
          prev.netPayableAmount !== nextNetPayable ||
          JSON.stringify(prev.details) !== JSON.stringify(newDetails) ||
          JSON.stringify(prev.costs || []) !== JSON.stringify(calc.computedCosts)
        ) {
          return {
            ...prev,
            details: newDetails,
            costs: calc.computedCosts,
            subTotal: nextSubTotal,
            vatTotal: nextVat,
            taxAmount: nextVat,
            totalAmount: nextTotal,
            vdsAmount: nextVds,
            tdsAmount: nextTds,
            netPayableAmount: nextNetPayable,
          };
        }
        return prev;
      }

      const rawSub = Math.max(0, lineNetTotals.reduce((a, b) => a + b, 0) - headerDiscount);
      const nextSubTotal = rawSub.toFixed(2);
      if (
        prev.subTotal !== nextSubTotal ||
        prev.totalAmount !== nextSubTotal ||
        prev.netPayableAmount !== nextSubTotal ||
        prev.vatTotal !== "0.00" ||
        prev.vdsAmount !== "0.00" ||
        prev.tdsAmount !== "0.00" ||
        JSON.stringify(prev.details) !== JSON.stringify(newDetails)
      ) {
        return {
          ...prev,
          details: newDetails,
          subTotal: nextSubTotal,
          vatTotal: "0.00",
          taxAmount: "0.00",
          totalAmount: nextSubTotal,
          vdsAmount: "0.00",
          tdsAmount: "0.00",
          netPayableAmount: nextSubTotal,
        };
      }
      return prev;
    });
  }, [formData.details, formData.costs, formData.discountAmount, formData.vendorId, selectOptions.costHeads]);

  const lineLabelOptions = useMemo(
    () =>
      (formData.details || []).map((d, index) => {
        const prod = selectOptions.products.find((p) => String(p.value) === String(d.product));
        return {
          index,
          label: prod?.label || (d.product ? `Product #${d.product}` : "Unselected item"),
        };
      }),
    [formData.details, selectOptions.products],
  );

  const normalizedStatus = String(formData.status || "DRAFT").toUpperCase();
  const isDraft = normalizedStatus === "DRAFT";
  const isPosted = normalizedStatus === "POSTED" || normalizedStatus === "PAID";

  const totalQuantity = useMemo(
    () =>
      formData.details.reduce(
        (sum, row) => sum + (Number.parseFloat(row.quantity) || 0),
        0,
      ),
    [formData.details],
  );

  const invoiceSourceLabel = useMemo(() => {
    const grnLabels = selectedGrnIds
      .map(
        (grnId) =>
          selectOptions.goodsReceipts.find((g) => g.value === String(grnId))?.label ||
          formData.details.find((d) => String(d.goodsReceiptId) === String(grnId))?.grnNo ||
          `GRN #${grnId}`,
      )
      .filter(Boolean);
    const grnLabel =
      grnLabels.length > 0
        ? Array.from(new Set(grnLabels)).join(", ")
        : formData.grnNo || "";
    const poLabel =
      formData.poNo ||
      selectOptions.purchaseOrders.find((p) => p.value === String(formData.purchaseOrderId))?.label ||
      (formData.purchaseOrderId ? `PO #${formData.purchaseOrderId}` : "");

    if (grnLabel && poLabel) return `${grnLabel} · ${poLabel}`;
    if (grnLabel) return grnLabel;
    if (poLabel) return poLabel;
    return "Manual Invoice";
  }, [
    selectedGrnIds,
    formData.details,
    formData.grnNo,
    formData.poNo,
    formData.purchaseOrderId,
    selectOptions.goodsReceipts,
    selectOptions.purchaseOrders,
  ]);

  const formSections = useMemo<Array<{ title: string; description?: string; fields: InventoryFieldConfig[]; }>>(() => [
    {
      title: "Purchase Invoice Information",
      description: "Create purchase invoice header and amount information.",
      fields: [
        { key: "invoiceNo", label: "Invoice No", type: "text", readOnly: isEditMode || isViewMode, placeholder: "Leave empty to auto-generate", colSpan: "half" },
        { key: "invoiceDate", label: "Invoice Date", type: "date", colSpan: "half" },
        { key: "vendorId", label: "Vendor", type: "select", searchable: true, options: selectOptions.vendors, colSpan: "half" },
        { key: "purchaseOrderId", label: "Purchase Order", type: "select", searchable: true, options: selectOptions.purchaseOrders, colSpan: "half" },
        { key: "mushak63No", label: "Vendor Mushak-6.3 No.", type: "text", placeholder: "e.g. M6.3-10293", colSpan: "half" },
        { key: "mushak63Date", label: "Mushak-6.3 Date", type: "date", colSpan: "half" },
        { key: "subTotal", label: "Subtotal (Excl. VAT Base)", type: "number", colSpan: "half", readOnly: true },
        { key: "discountAmount", label: "Header Discount", type: "number", colSpan: "half" },
        { key: "vatTotal", label: "Actual VAT Total (মূসক)", type: "number", colSpan: "half", readOnly: true },
        { key: "totalAmount", label: "Gross Vendor Total", type: "number", colSpan: "half", readOnly: true },
        { key: "remarks", label: "Remarks", type: "textarea", colSpan: "full" },
      ],
    },
    {
      title: "Statutory Certificates & References (BD Law)",
      description: "Mushak-6.6 / VDS / TDS certificate references. Actual VAT, VDS, TDS & landed costs are configured in the Actual Costs & Taxes section below.",
      fields: [
        { key: "vdsCertificateNo", label: "Mushak-6.6 / VDS Certificate No.", type: "text", placeholder: "Generated or serial", colSpan: "half" },
        { key: "vdsCertificateDate", label: "VDS Certificate Date", type: "date", colSpan: "half" },
        { key: "tdsCertificateNo", label: "TDS Certificate / Challan Ref", type: "text", placeholder: "Tax Challan No.", colSpan: "half" },
        { key: "netPayableAmount", label: "Net Payable to Vendor", type: "number", readOnly: true, colSpan: "half" },
      ],
    },
  ], [selectOptions, isEditMode, isViewMode]);

  const handlePost = async () => {
    if (!id) return;
    try {
      setIsPosting(true);
      setErrorMessage("");
      await postPurchaseInvoice(id);
      const reloaded = await getPurchaseInvoiceById(id);
      setFormData(reloaded);
      router.refresh();
    } catch (error) {
      console.error("Failed to post purchase invoice:", error);
      setErrorMessage(error instanceof Error ? error.message : "Failed to post purchase invoice.");
    } finally {
      setIsPosting(false);
    }
  };

  const canCancelInvoice = Boolean(id && normalizedStatus === "POSTED");

  const handleCancelInvoice = async () => {
    if (!id || !canCancelInvoice) return;
    if (
      !confirm(
        `Cancel & reverse purchase invoice ${formData.invoiceNo || id}? This will reverse its GL journal entry, revert GRN invoiced quantities, and undo landed-cost stock revaluations.`,
      )
    ) {
      return;
    }

    try {
      setIsPosting(true);
      setErrorMessage("");
      await updatePurchaseInvoiceStatus(id, "CANCELLED");
      const reloaded = await getPurchaseInvoiceById(id);
      setFormData(reloaded);
      router.refresh();
    } catch (error) {
      console.error("Failed to cancel purchase invoice:", error);
      setErrorMessage(error instanceof Error ? error.message : "Failed to cancel purchase invoice.");
    } finally {
      setIsPosting(false);
    }
  };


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
      <div className="sticky left-0 right-0 top-0 z-10 mx-auto flex items-center justify-between bg-white py-10">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">{pageTitle}</h1>
          <p className="text-xs font-medium text-slate-500">
            Inventory Management · Purchase Invoice
            {formData.invoiceNo ? ` · ${formData.invoiceNo}` : ""}
          </p>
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

          {isViewMode && isDraft && id && (
            <button
              type="button"
              onClick={() => router.push(`/inventory/purchase-invoice/${id}?mode=edit`)}
              className="rounded-lg border border-slate-200 bg-white px-5 py-2 text-xs font-bold uppercase text-slate-600 transition-all hover:bg-slate-50 hover:cursor-pointer"
            >
              Edit
            </button>
          )}

          {isDraft && id && (
            <button
              type="button"
              onClick={handlePost}
              disabled={isPosting || saving}
              className="flex items-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50 px-5 py-2 text-xs font-bold uppercase text-indigo-700 transition-all hover:bg-indigo-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-70 hover:cursor-pointer"
            >
              <Send size={15} />
              {isPosting ? "Posting..." : "Post Invoice"}
            </button>
          )}

          {canCancelInvoice && (
            <button
              type="button"
              onClick={() => void handleCancelInvoice()}
              disabled={isPosting || saving}
              className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-5 py-2 text-xs font-bold uppercase text-red-700 transition-all hover:bg-red-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-70 hover:cursor-pointer"
            >
              <XCircle size={15} />
              {isPosting ? "Reversing..." : "Cancel & Reverse"}
            </button>
          )}

          {id && normalizedStatus === "PAID" && (
            <button
              type="button"
              onClick={() => router.push("/finance/payment-voucher")}
              className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 text-xs font-bold uppercase text-amber-700 transition-all hover:bg-amber-600 hover:text-white hover:cursor-pointer"
              title="Reverse the linked Payment Voucher first to reopen this invoice for cancellation"
            >
              <XCircle size={15} />
              Reverse Voucher First
            </button>
          )}

          {!isViewMode && (
            <button
              type="submit"
              disabled={saving || isPosting}
              className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-70 hover:cursor-pointer"
            >
              <Save size={16} />
              {saving ? "Saving..." : isEditMode ? "Update now" : "Save now"}
            </button>
          )}
        </div>
      </div>
      {errorMessage && <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">{errorMessage}</div>}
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
              extraContent={
                <div className="mt-6 border-t border-slate-100 pt-6">
                  <div className="mb-2 flex items-center justify-between">
                    <label className="ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500">
                      Goods Receipts (One or Multiple GRNs)
                    </label>
                    {!isViewMode &&
                      filteredGoodsReceipts.filter((g) => !selectedGrnIds.includes(g.value)).length > 1 && (
                        <button
                          type="button"
                          onClick={handleAddAllMatchingGoodsReceipts}
                          className="rounded-lg bg-blue-50 px-3 py-1 text-[11px] font-bold uppercase text-accent-blue transition-all hover:bg-blue-100 hover:cursor-pointer"
                        >
                          + Add All Matching GRNs (
                          {filteredGoodsReceipts.filter((g) => !selectedGrnIds.includes(g.value)).length})
                        </button>
                      )}
                  </div>

                  {selectedGrnIds.length > 0 && (
                    <div className="mb-3 flex flex-wrap gap-2">
                      {selectedGrnIds.map((grnId) => {
                        const grnOpt = selectOptions.goodsReceipts.find((g) => g.value === String(grnId));
                        const detailGrnNo = formData.details.find(
                          (d) => String(d.goodsReceiptId) === String(grnId),
                        )?.grnNo;
                        const label = grnOpt?.label || detailGrnNo || `GRN #${grnId}`;
                        return (
                          <span
                            key={grnId}
                            className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50/70 px-3 py-1.5 text-xs font-bold text-blue-700"
                          >
                            <span>{label}</span>
                            {!isViewMode && (
                              <button
                                type="button"
                                onClick={() => handleRemoveGoodsReceipt(grnId)}
                                className="rounded-full px-1 text-blue-500 transition-colors hover:bg-blue-200/60 hover:text-red-600 hover:cursor-pointer"
                                title="Remove GRN and its lines"
                              >
                                ×
                              </button>
                            )}
                          </span>
                        );
                      })}
                    </div>
                  )}

                  {!isViewMode ? (
                    <div className="relative">
                      <SearchableSelect
                        disabled={isViewMode || saving}
                        value=""
                        onChange={(e) => {
                          if (e.target.value) {
                            void handleAddGoodsReceipt(e.target.value);
                          }
                        }}
                        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 pr-10 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500"
                      >
                        <option value="">
                          {selectedGrnIds.length > 0
                            ? "+ Select another Goods Receipt to add..."
                            : "Select Goods Receipt(s)..."}
                        </option>
                        {filteredGoodsReceipts
                          .filter((option) => !selectedGrnIds.includes(option.value))
                          .map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                              {option.meta ? ` · ${option.meta}` : ""}
                            </option>
                          ))}
                      </SearchableSelect>
                      <ChevronDown
                        className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                        size={16}
                      />
                    </div>
                  ) : (
                    selectedGrnIds.length === 0 && (
                      <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-500">
                        {formData.grnNo || "No Goods Receipt linked"}
                      </div>
                    )
                  )}
                </div>
              }
            />
          ))}
          <PurchaseInvoiceDetailsSection
            details={formData.details}
            variantsMap={variantsMap}
            setVariantsMap={setVariantsMap}
            disabled={isViewMode || saving}
            productOptions={selectOptions.products}
            goodsReceiptOptions={selectOptions.goodsReceipts}
            onChange={(details) => updateForm("details", details)}
          />

          <PurchaseCostsSection
            title="Actual Costs & Taxes"
            modeBadge="ACTUAL"
            costs={formData.costs || []}
            costHeadOptions={selectOptions.costHeads}
            vendorOptions={selectOptions.vendors}
            mainVendorId={formData.vendorId}
            lineOptions={lineLabelOptions}
            summary={costSummary}
            disabled={isViewMode || saving}
            onChange={(costs) => updateForm("costs", costs)}
          />
        </div>
        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
            <div className="mb-6 flex items-center gap-2">
              <Package size={18} className="text-accent-blue" />
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Invoice Setup</h3>
            </div>

            <div className="space-y-4">
              <SummaryItem label="Current Status">
                <span
                  className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold uppercase ${
                    isPosted
                      ? "bg-emerald-50 text-emerald-600"
                      : normalizedStatus === "CANCELLED"
                        ? "bg-slate-100 text-slate-600"
                        : "bg-amber-50 text-amber-600"
                  }`}
                >
                  {formData.status || "DRAFT"}
                </span>
              </SummaryItem>

              <SummaryItem label="Invoice No" value={formData.invoiceNo || "Generated by backend"} />
              <SummaryItem label="Invoice Source" value={invoiceSourceLabel} />
              <SummaryItem label="Total Quantity" value={totalQuantity.toLocaleString()} />
              <SummaryItem
                label="Subtotal (Excl. VAT Base)"
                value={`৳ ${Number(formData.subTotal || 0).toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}`}
              />
              {costSummary.inventoryCostTotal > 0 && (
                <SummaryItem
                  label="Actual Inventory Costs"
                  value={`৳ ${costSummary.inventoryCostTotal.toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}`}
                />
              )}
              {costSummary.directExpenseTotal > 0 && (
                <SummaryItem
                  label="Direct Expenses"
                  value={`৳ ${costSummary.directExpenseTotal.toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}`}
                />
              )}
              <SummaryItem
                label="Recoverable VAT (মূসক)"
                value={`৳ ${costSummary.recoverableVat.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}`}
              />
              {costSummary.nonRecoverableTax > 0 && (
                <SummaryItem
                  label="Non-Recoverable Tax"
                  value={`৳ ${costSummary.nonRecoverableTax.toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}`}
                />
              )}
              {costSummary.otherVendorPayableTotal > 0 && (
                <SummaryItem
                  label="Other Vendor Payable (Auto-Bill on Post)"
                  value={`৳ ${costSummary.otherVendorPayableTotal.toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}`}
                />
              )}
              {costSummary.thirdPartyPayableTotal > 0 && (
                <SummaryItem
                  label="3rd-Party Payable (Non-Vendor)"
                  value={`৳ ${costSummary.thirdPartyPayableTotal.toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}`}
                />
              )}
              <SummaryItem
                label="Gross Vendor Total"
                value={`৳ ${Number(formData.totalAmount || 0).toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}`}
              />
              {Number(formData.vdsAmount || 0) > 0 && (
                <SummaryItem
                  label="VDS Withheld (-)"
                  value={`- ৳ ${Number(formData.vdsAmount || 0).toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}`}
                />
              )}
              {Number(formData.tdsAmount || 0) > 0 && (
                <SummaryItem
                  label="TDS Withheld (-)"
                  value={`- ৳ ${Number(formData.tdsAmount || 0).toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}`}
                />
              )}
              <SummaryItem
                label="Net Payable to Vendor"
                value={`৳ ${Number(formData.netPayableAmount || formData.totalAmount || 0).toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}`}
              />
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}

function SummaryItem({
  label,
  value,
  children,
}: {
  label: string;
  value?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-4">
      <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">{label}</p>
      <div className="mt-1 text-sm font-bold text-slate-800">{children ?? value ?? "—"}</div>
    </div>
  );
}

function InventoryFormSection<T extends object>({ title, description, fields, formData, disabled, onChange, extraContent }: { title: string; description?: string; fields: InventoryFieldConfig[]; formData: T; disabled: boolean; onChange: <K extends keyof T>(key: K, value: T[K]) => void; extraContent?: React.ReactNode; }) {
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
      {extraContent}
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
  goodsReceiptOptions,
  onChange,
}: {
  details: import("@/types/inventory/purchase-invoice").PurchaseInvoiceDetailFormData[];
  variantsMap: Record<string, { value: string; label: string; }[]>;
  setVariantsMap: React.Dispatch<React.SetStateAction<Record<string, { value: string; label: string; }[]>>>;
  disabled: boolean;
  productOptions: { value: string; label: string; meta?: string; }[];
  goodsReceiptOptions: { value: string; label: string; }[];
  onChange: (details: import("@/types/inventory/purchase-invoice").PurchaseInvoiceDetailFormData[]) => void;
}) {
  // Keep detail creation local so the form stays synchronous and predictable.
  const createDetail = () => ({ id: Date.now(), product: "", variant: "", variantId: "", quantity: "", unitPrice: "", discountAmount: "0", lineTotal: "" });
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

    // Recalculate net line total (qty * unitPrice - lineDiscount)
    if (patch.quantity !== undefined || patch.unitPrice !== undefined || patch.discountAmount !== undefined || patch.product) {
      const q = parseFloat(updatedDetails[index].quantity) || 0;
      const p = parseFloat(updatedDetails[index].unitPrice) || 0;
      const disc = Math.max(0, parseFloat(updatedDetails[index].discountAmount || "0") || 0);
      const lineTotal = Math.max(0, q * p - disc);
      updatedDetails[index].lineTotal = lineTotal.toFixed(2);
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
                  {(detail.grnNo || detail.goodsReceiptId) && (
                    <span className="rounded-md border border-blue-100 bg-blue-50 px-2 py-0.5 text-[10px] font-bold uppercase text-blue-700">
                      {detail.grnNo ||
                        goodsReceiptOptions.find((g) => g.value === String(detail.goodsReceiptId))?.label ||
                        `GRN #${detail.goodsReceiptId}`}
                    </span>
                  )}
                </div>
                {!disabled && (
                  <button type="button" onClick={() => removeDetail(index)} className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-500">
                    Delete
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-6">
                <div className="lg:col-span-2">
                  <SmallSelect
                    label="Product" value={detail.product}
                    options={productOptions}
                    disabled={disabled} onChange={(value) => updateDetail(index, { product: value })}
                  />
                </div>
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
                  label="Line Discount" value={detail.discountAmount || "0"}
                  disabled={disabled} onChange={(value) => updateDetail(index, { discountAmount: value })}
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
