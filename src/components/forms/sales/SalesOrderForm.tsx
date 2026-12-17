"use client";
import DocumentQuantitySummary from "@/components/transactions/DocumentQuantitySummary";
import SearchableSelect from "@/components/ui/SearchableSelect";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, ChevronDown, ExternalLink, Package, Plus, Save, Send, Trash2, Undo2 } from "lucide-react";
import type { SalesOrderDetailFormData, SalesOrderFieldConfig, SalesOrderFormData, SalesOrderSelectOption } from "@/types/sales/sales-order";
import { buildSalesOrderPayload, confirmSalesOrder, createSalesOrder, createSalesOrderDetail, emptySalesOrderFormData, fetchNextOrderNo, fetchSalesOrderDependencyOptions, getSalesOrder, submitSalesOrderToWorkflow, updateSalesOrder } from "@/services/sales/sales-order-service";
import { getSalesQuotation } from "@/services/sales/sales-quotation-service";
import { getProductById } from "@/services/inventory/product-service";
import { calculateLineVat, calculateDocumentTotals } from "@/utils/vat-calculator";
import { getPriceListDisplayLabel, resolveProductPriceForCustomer } from "@/utils/product-pricing";
import { prorateLineDiscounts, remainingQuantity } from "@/utils/sales-allocation";
import DiscountsManager from "./DiscountsManager";

function formatVariantOptions(variants: any[]): SalesOrderSelectOption[] {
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

type SalesOrderFormMode = "create" | "edit" | "view";

type SalesOrderFormProps = {
  mode?: SalesOrderFormMode;
  id?: string | null;
};

type SelectOptionsState = {
  customers: SalesOrderSelectOption[];
  opportunities: SalesOrderSelectOption[];
  warehouses: SalesOrderSelectOption[];
  products: SalesOrderSelectOption[];
  referenceOrders: SalesOrderSelectOption[];
  salesQuotations: SalesOrderSelectOption[];
};

const orderStatusOptions = [
  { value: "DRAFT", label: "Draft" },
  { value: "SUBMITTED", label: "Submitted" },
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "SHIPPED", label: "Shipped" },
  { value: "INVOICED", label: "Invoiced" },
  { value: "REJECTED", label: "Rejected" },
  { value: "CANCELLED", label: "Cancelled" },
];

const orderTypeOptions = [
  { value: "STANDARD", label: "Standard" },
  { value: "RETURN", label: "Return" },
];

const salesChannelOptions = [
  { value: "B2B", label: "B2B" },
  { value: "B2C", label: "B2C" },
  { value: "RETAIL", label: "Retail" },
  { value: "ECOMMERCE", label: "E-Commerce" },
];

const nonConfirmableStatuses = new Set(["CONFIRMED", "SHIPPED", "INVOICED", "CANCELLED"]);

function isMeaningfulSalesOrderDetail(detail: { product?: string; quantity?: number; }) {
  return Boolean(detail.product && Number(detail.quantity ?? 0) > 0);
}

function createEmptyOrderForm(): SalesOrderFormData {
  return {
    ...emptySalesOrderFormData,
    details: [createSalesOrderDetail(1)],
  };
}

const emptySelectOptions: SelectOptionsState = {
  customers: [],
  opportunities: [],
  warehouses: [],
  products: [],
  referenceOrders: [],
  salesQuotations: [],
};

export default function SalesOrderForm({ mode = "create", id = null }: SalesOrderFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [formData, setFormData] = useState<SalesOrderFormData>(createEmptyOrderForm);
  const [selectOptions, setSelectOptions] = useState<SelectOptionsState>(emptySelectOptions);
  const [variantsMap, setVariantsMap] = useState<Record<string, SalesOrderSelectOption[]>>({});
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
  const [confirming, setConfirming] = useState(false);
  const [loadingReferenceOrder, setLoadingReferenceOrder] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const isReturnOrder = String(formData.orderType).toUpperCase() === "RETURN";
  const canConfirmReturnOrder = Boolean(
    id && isReturnOrder && !nonConfirmableStatuses.has(normalizedStatus),
  );

  const loadVariantsForProducts = async (productIds: string[]) => {
    const validIds = Array.from(new Set(productIds.filter(Boolean)));
    if (validIds.length === 0) return;
    try {
      const results = await Promise.all(
        validIds.map(async (productId) => {
          try {
            const prod = await getProductById(productId);
            const opts = prod?.variants && prod.variants.length > 0 ? formatVariantOptions(prod.variants) : [];
            return { productId, opts };
          } catch {
            return { productId, opts: [] };
          }
        })
      );
      setVariantsMap((prev) => {
        const next = { ...prev };
        for (const { productId, opts } of results) {
          next[productId] = opts;
        }
        return next;
      });
    } catch (err) {
      console.error("Failed to load variants for products", productIds, err);
    }
  };

  const loadVariantsForProduct = (productId: string) => {
    if (!productId) return;
    void loadVariantsForProducts([productId]);
  };

  const pageTitle = isViewMode
    ? isReturnOrder
      ? "View Return Sales Order"
      : "View Sales Order"
    : isEditMode
      ? isReturnOrder
        ? "Edit Return Sales Order"
        : "Edit Sales Order"
      : isReturnOrder
        ? "Create Return Sales Order"
        : "Create New Sales Order";

  const pageDescription = isReturnOrder
    ? "Create a return order against an original sales order and confirm it through the backend workflow."
    : "Create and manage customer sales orders with product line details.";

  const headerFields = useMemo<SalesOrderFieldConfig[]>(() => {
    const fields: SalesOrderFieldConfig[] = [];

    if (isReturnOrder) {
      fields.push({
        key: "referenceOrder",
        label: "Original Sales Order",
        type: "select", searchable: true,
        options: selectOptions.referenceOrders,
        colSpan: "full",
      });
    } else {
      fields.push({
        key: "salesQuotation",
        label: "Sales Quotation",
        type: "select", searchable: true,
        options: selectOptions.salesQuotations,
        colSpan: "full",
      });
    }

    fields.push(
      {
        key: "orderNo",
        label: "Order No",
        type: "text",
        colSpan: "full",
        placeholder: "Leave empty to auto-generate (e.g. SO-00001)",
      },
      { key: "orderDate", label: "Order Date", type: "date" },
      { key: "status", label: "Status", type: "select", options: orderStatusOptions },
      { key: "salesChannel", label: "Sales Channel", type: "select", options: salesChannelOptions },
      {
        key: "opportunity",
        label: "CRM Opportunity (Optional)",
        type: "select",
        searchable: true,
        options: [{ value: "", label: "— None —" }, ...selectOptions.opportunities],
      },
      { key: "customer", label: "Customer", type: "select", searchable: true, options: selectOptions.customers },
      { key: "warehouse", label: "Warehouse", type: "select", searchable: true, options: selectOptions.warehouses },
      { key: "orderType", label: "Order Type", type: "select", options: orderTypeOptions }
    );

    fields.push(
      { key: "subTotal", label: isReturnOrder ? "Return Sub Total (Excl. VAT)" : "Sub Total (Excl. VAT)", type: "number", readOnly: true },
      { key: "vatTotal", label: isReturnOrder ? "Return Total VAT" : "Total VAT", type: "number", readOnly: true },
      { key: "totalAmount", label: isReturnOrder ? "Return Total" : "Grand Total", type: "number", readOnly: true },
      { key: "remarks", label: "Remarks", type: "textarea", colSpan: "full" },
    );

    return fields;
  }, [
    isReturnOrder,
    selectOptions.customers,
    selectOptions.opportunities,
    selectOptions.referenceOrders,
    selectOptions.salesQuotations,
    selectOptions.warehouses,
  ]);

  const lineFields = useMemo<SalesOrderFieldConfig[]>(() => {
    if (isReturnOrder) {
      return [
        { key: "product", label: "Product", type: "select", searchable: true, options: selectOptions.products },
        { key: "quantity", label: "Return Quantity", type: "number" },
        { key: "shippedQuantity", label: "Shipped Quantity", type: "number", readOnly: true },
        { key: "returnedQuantity", label: "Previously Returned", type: "number", readOnly: true },
        { key: "unitPrice", label: "Unit Price", type: "number" },
        { key: "vatRate", label: "VAT Rate (%)", type: "number", placeholder: "e.g. 15", readOnly: true },
        {
          key: "isVatInclusive",
          label: "VAT Inclusive",
          type: "select",
          options: [
            { value: "false", label: "No (Exclusive - Added on Top)" },
            { value: "true", label: "Yes (Inclusive - Inside Price)" },
          ],
          readOnly: true,
        },
        { key: "vatTotal", label: "VAT Amount", type: "number", readOnly: true },
        { key: "lineTotal", label: "Return Line Total", type: "number", readOnly: true },
      ];
    }

    return [
      { key: "product", label: "Product", type: "select", searchable: true, options: selectOptions.products },
      ...(formData.salesQuotation
        ? [
            { key: "quotationQuantity", label: "Quoted Qty", type: "number", readOnly: true } as SalesOrderFieldConfig,
            { key: "quotationOrderedQuantity", label: "Previously Ordered", type: "number", readOnly: true } as SalesOrderFieldConfig,
            { key: "quotationAvailableQuantity", label: "Available Quotation Qty", type: "number", readOnly: true } as SalesOrderFieldConfig,
          ]
        : []),
      { key: "quantity", label: formData.salesQuotation ? "Order Qty" : "Quantity", type: "number" },
      { key: "shippedQuantity", label: "Delivered / Shipped Qty", type: "number", readOnly: true },
      { key: "returnedQuantity", label: "Returned Quantity", type: "number", readOnly: true },
      { key: "unitPrice", label: "Unit Price", type: "number" },
      { key: "vatRate", label: "VAT Rate (%)", type: "number", placeholder: "e.g. 15" },
      {
        key: "isVatInclusive",
        label: "VAT Inclusive",
        type: "select",
        options: [
          { value: "false", label: "No (Exclusive - Added on Top)" },
          { value: "true", label: "Yes (Inclusive - Inside Price)" },
        ],
      },
      { key: "vatTotal", label: "VAT Amount", type: "number", readOnly: true },
      { key: "lineTotal", label: "Line Total", type: "number", readOnly: true },
    ];
  }, [formData.salesQuotation, isReturnOrder, selectOptions.products]);

  useEffect(() => {
    let cancelled = false;

    async function loadDependencies() {
      try {
        const options = await fetchSalesOrderDependencyOptions();
        if (!cancelled) setSelectOptions(options);
      } catch (error) {
        console.error("Failed to load sales order dropdowns:", error);
        if (!cancelled) {
          setErrorMessage(error instanceof Error ? error.message : "Failed to load sales order dropdowns.");
        }
      }
    }

    void loadDependencies();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadSalesOrder() {
      if ((!isEditMode && !isViewMode) || !id) {
        let nextNo = "";
        try {
          nextNo = await fetchNextOrderNo();
        } catch (e) {
          console.error("Failed to fetch next order number:", e);
        }
        if (!cancelled) {
          const urlOppId = searchParams.get("opportunityId") || "";
          const urlCustId = searchParams.get("customerId") || "";
          setFormData({
            ...createEmptyOrderForm(),
            orderNo: nextNo,
            orderDate: new Date().toISOString().split("T")[0],
            opportunity: urlOppId,
            customer: urlCustId,
          });
          setLoading(false);
        }
        return;
      }

      try {
        setLoading(true);
        setErrorMessage("");
        const order = await getSalesOrder(id);
        if (!cancelled) {
          if (!order.orderNo) {
            order.orderNo = `SO-${String(id).padStart(5, "0")}`;
          }
          if (order.salesQuotation && order.details.some((d) => d.quotationQuantity === undefined)) {
            try {
              const quotation = await getSalesQuotation(order.salesQuotation);
              order.details = order.details.map((d) => {
                const matchedSqd = quotation.details.find(
                  (sqd) =>
                    String(sqd.product) === String(d.product) &&
                    (!sqd.variantId || !d.variantId || String(sqd.variantId) === String(d.variantId)),
                );
                if (!matchedSqd) return d;
                const quotedQty = Number(matchedSqd.quantity ?? 0);
                const totalOrderedOnQuotation = Number(matchedSqd.orderedQuantity ?? 0);
                const otherOrdered = Math.max(0, totalOrderedOnQuotation - Number(d.quantity ?? 0));
                const availQty = Math.max(0, quotedQty - otherOrdered);
                return {
                  ...d,
                  quotationQuantity: d.quotationQuantity ?? quotedQty,
                  quotationOrderedQuantity: d.quotationOrderedQuantity ?? otherOrdered,
                  quotationAvailableQuantity: d.quotationAvailableQuantity ?? availQty,
                };
              });
            } catch {
              // ignore fallback error
            }
          }
          const pids = Array.from(new Set((order.details || []).map((d) => String(d.product)).filter(Boolean)));
          await loadVariantsForProducts(pids);
          if (!cancelled) {
            setFormData(order);
          }
        }
      } catch (error) {
        console.error("Failed to load sales order:", error);
        if (!cancelled) {
          setErrorMessage(error instanceof Error ? error.message : "Failed to load sales order.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadSalesOrder();

    return () => {
      cancelled = true;
    };
  }, [id, isEditMode, isViewMode]);

  const applySalesQuotationToOrder = async (quotationId: string) => {
    const selectedQuotationId = quotationId.trim();
    if (!selectedQuotationId) return;

    try {
      const quotation = await getSalesQuotation(selectedQuotationId);
      const sourceDetails = quotation.details.filter(isMeaningfulSalesOrderDetail);
      const quotationDetails = sourceDetails.map((detail, index) => {
        const quotedQuantity = Number(detail.quantity ?? 0);
        const previouslyOrdered = Number(detail.orderedQuantity ?? 0);
        const availableQuantity = remainingQuantity(quotedQuantity, previouslyOrdered);
        const price = Number(detail.unitPrice ?? 0);
        const sourceDiscounts = (detail.discounts || []).map((discount) => ({ ...discount }));
        const lineDiscounts = prorateLineDiscounts(sourceDiscounts, availableQuantity, quotedQuantity);
        const discountAmt = lineDiscounts.reduce((sum, d) => sum + Number(d.discountAmount || 0), 0);
        const vatRate = Number(detail.vatRate ?? 0);
        const isVatInclusive = String(detail.isVatInclusive) === "true" || detail.isVatInclusive === true;
        const vatResult = calculateLineVat(availableQuantity, price, discountAmt, vatRate, isVatInclusive);

        return {
          id: Date.now() + index,
          product: detail.product,
          productName: detail.productName,
          variant: String(detail.variantId || detail.variant || ""),
          variantId: String(detail.variantId || detail.variant || ""),
          variantSku: detail.variantSku || "",
          productSerialTracked: (detail as unknown as { productSerialTracked?: boolean }).productSerialTracked,
          quotationQuantity: quotedQuantity,
          quotationOrderedQuantity: previouslyOrdered,
          quotationAvailableQuantity: availableQuantity,
          sourceDiscounts,
          quantity: availableQuantity,
          shippedQuantity: 0,
          invoicedQuantity: 0,
          returnedQuantity: 0,
          unitPrice: price,
          vatRate,
          isVatInclusive,
          vatTotal: vatResult.vatTotal,
          discounts: lineDiscounts,
          lineTotal: vatResult.lineTotal,
        };
      });

      if (!quotationDetails.length) {
        setErrorMessage(
          "Selected sales quotation has no line details from backend. Please check GET /api/v1/sales/quotations/{id} returns details.",
        );
      } else if (!quotationDetails.some((detail) => Number(detail.quotationAvailableQuantity ?? 0) > 0)) {
        setErrorMessage("All quantities on the selected quotation have already been converted to orders.");
      } else {
        setErrorMessage("");
      }

      const pids = Array.from(new Set(quotationDetails.map((d) => String(d.product)).filter(Boolean)));
      await loadVariantsForProducts(pids);

      setFormData((previous) => {
        if (String(previous.salesQuotation || "") !== selectedQuotationId) return previous;

        const details = quotationDetails.length ? quotationDetails : [createSalesOrderDetail(Date.now())];
        const docTotals = calculateDocumentTotals(details, quotation.discounts || previous.discounts || []);

        return {
          ...previous,
          salesChannel: quotation.salesChannel || previous.salesChannel || "B2C",
          customer: quotation.customer || previous.customer,
          opportunity: quotation.opportunity || previous.opportunity,
          warehouse: quotation.warehouse || previous.warehouse,
          discounts: quotation.discounts || [],
          subTotal: docTotals.subTotal,
          vatTotal: docTotals.vatTotal,
          totalAmount: docTotals.totalAmount,
          details,
        };
      });
    } catch (error) {
      console.error("Failed to load sales quotation details:", error);
      setErrorMessage(error instanceof Error ? error.message : "Failed to load selected sales quotation details.");
    }
  };

  const applyReferenceOrderToReturn = async (referenceOrderId: string) => {
    const selectedReferenceOrderId = referenceOrderId.trim();
    if (!selectedReferenceOrderId) return;

    try {
      setLoadingReferenceOrder(true);
      setErrorMessage("");
      const referenceOrder = await getSalesOrder(selectedReferenceOrderId);
      const referenceDetails = referenceOrder.details.filter((detail) => Boolean(detail.product));

      if (!referenceDetails.length) {
        setErrorMessage(
          "Selected original sales order has no product details from backend. Please check GET /api/v1/sales/orders/{id} returns details.",
        );
      }

      setFormData((previous) => {
        if (
          String(previous.referenceOrder || "") !== selectedReferenceOrderId ||
          String(previous.orderType).toUpperCase() !== "RETURN"
        ) {
          return previous;
        }

        const details = referenceDetails.length
          ? referenceDetails.map((detail, index) => {
            const vatRate = Number(detail.vatRate ?? 0);
            const isVatInclusive = String(detail.isVatInclusive) === "true" || detail.isVatInclusive === true;
            return {
              id: Date.now() + index,
              apiId: undefined,
              product: detail.product,
              productName: detail.productName,
              variant: detail.variant || detail.variantId || "",
              variantId: detail.variantId || detail.variant || "",
              variantSku: detail.variantSku || "",
              productSerialTracked: detail.productSerialTracked,
              quantity: 0,
              shippedQuantity: Number(detail.shippedQuantity ?? 0),
              returnedQuantity: Number(detail.returnedQuantity ?? 0),
              unitPrice: Number(detail.unitPrice ?? 0),
              vatRate,
              isVatInclusive,
              vatTotal: 0,
              discounts: [],
              lineTotal: 0,
            };
          })
          : [createSalesOrderDetail(Date.now())];

        return {
          ...previous,
          status: "DRAFT",
          customer: referenceOrder.customer,
          warehouse: referenceOrder.warehouse,
          salesQuotation: "",
          subTotal: 0,
          vatTotal: 0,
          totalAmount: 0,
          discounts: [],
          details,
        };
      });
    } catch (error) {
      console.error("Failed to load original sales order:", error);
      setErrorMessage(error instanceof Error ? error.message : "Failed to load the original sales order.");
    } finally {
      setLoadingReferenceOrder(false);
    }
  };

  const getCustomerPriceList = (customerId?: string) => {
    if (!customerId) return undefined;
    return selectOptions.customers.find((c) => String(c.value) === String(customerId))?.priceList;
  };

  const selectedCustomerPriceList = useMemo(
    () => getCustomerPriceList(formData.customer),
    [formData.customer, selectOptions.customers],
  );

  const repriceLinesForCustomer = async (customerId: string, docDate: string) => {
    if (isReturnOrder || formData.salesQuotation) return;
    const productIds = Array.from(
      new Set(formData.details.map((d) => String(d.product || "")).filter(Boolean)),
    );
    if (productIds.length === 0) return;

    const priceList = getCustomerPriceList(customerId);
    const productEntries = await Promise.all(
      productIds.map(async (pid) => {
        try {
          const prod = await getProductById(pid);
          return [pid, prod] as const;
        } catch {
          return [pid, null] as const;
        }
      }),
    );
    const productMap = new Map(productEntries);

    setFormData((prev) => {
      if (String(prev.customer || "") !== String(customerId || "")) return prev;
      if (String(prev.orderType || "").toUpperCase() === "RETURN" || prev.salesQuotation) return prev;
      const details = prev.details.map((detail) => {
        const prod = productMap.get(String(detail.product || ""));
        if (!prod) return detail;
        const resolved = resolveProductPriceForCustomer(prod, priceList, docDate);
        const updated = {
          ...detail,
          unitPrice: resolved.unitPrice > 0 ? resolved.unitPrice : detail.unitPrice,
          vatRate: resolved.vatRate >= 0 ? resolved.vatRate : detail.vatRate,
          isVatInclusive: resolved.isVatInclusive,
        };
        const quantity = Number(updated.quantity ?? 0);
        const unitPrice = Number(updated.unitPrice ?? 0);
        const lineDiscount = (updated.discounts || []).reduce((sum, d) => sum + Number(d.discountAmount || 0), 0);
        const vatResult = calculateLineVat(quantity, unitPrice, lineDiscount, Number(updated.vatRate ?? 0), Boolean(updated.isVatInclusive));
        return {
          ...updated,
          vatTotal: vatResult.vatTotal,
          lineTotal: vatResult.lineTotal,
        };
      });
      const totals = calculateDocumentTotals(details, prev.discounts || []);
      return {
        ...prev,
        details,
        subTotal: totals.subTotal,
        vatTotal: totals.vatTotal,
        totalAmount: totals.totalAmount,
      };
    });
  };

  const updateForm = <K extends keyof SalesOrderFormData>(key: K, value: SalesOrderFormData[K]) => {
    setSuccessMessage("");

    if (key === "orderType") {
      const nextType = String(value || "STANDARD").toUpperCase();
      setFormData((previous) => ({
        ...previous,
        orderType: nextType,
        status: nextType === "RETURN" ? "DRAFT" : previous.status,
        customer: nextType === "RETURN" ? "" : previous.customer,
        warehouse: nextType === "RETURN" ? "" : previous.warehouse,
        salesQuotation: nextType === "RETURN" ? "" : previous.salesQuotation,
        referenceOrder: "",
        totalAmount: 0,
        discounts: [],
        details: [createSalesOrderDetail(Date.now())],
      }));
      setErrorMessage("");
      return;
    }

    if (key === "referenceOrder" && isReturnOrder) {
      const referenceOrderId = String(value ?? "").trim();
      setFormData((previous) => ({
        ...previous,
        referenceOrder: referenceOrderId,
        customer: "",
        warehouse: "",
        totalAmount: 0,
        discounts: [],
        details: [createSalesOrderDetail(Date.now())],
      }));
      setErrorMessage("");
      if (referenceOrderId) void applyReferenceOrderToReturn(referenceOrderId);
      return;
    }

    setFormData((previous) => {
      const updated = { ...previous, [key]: value };
      if (key === "opportunity" && value) {
        const matchedOpp = selectOptions.opportunities.find(
          (o) => String(o.value) === String(value),
        );
        if (matchedOpp?.customerId && !updated.customer) {
          updated.customer = String(matchedOpp.customerId);
        }
      }
      if (key === "discounts") {
        const discounts = Array.isArray(value) ? value : [];
        const docTotals = calculateDocumentTotals(updated.details, discounts as any);
        updated.subTotal = docTotals.subTotal;
        updated.vatTotal = docTotals.vatTotal;
        updated.totalAmount = docTotals.totalAmount;
      }
      return updated;
    });

    if (key === "salesQuotation" && !isReturnOrder) {
      void applySalesQuotationToOrder(String(value ?? ""));
      return;
    }

    if ((key === "customer" || key === "orderDate") && !isReturnOrder && !formData.salesQuotation) {
      const resolvedCust = key === "customer" ? String(value ?? "") : formData.customer;
      const resolvedDate = key === "orderDate" ? String(value ?? "") : formData.orderDate;
      void repriceLinesForCustomer(resolvedCust, resolvedDate);
    }
  };

  const updateDetail = <K extends keyof SalesOrderDetailFormData>(
    detailId: number,
    key: K,
    value: SalesOrderDetailFormData[K],
  ) => {
    setSuccessMessage("");

    if (key === "product") {
      const productId = String(value);
      if (productId) {
        const activePriceList = selectedCustomerPriceList;
        const activeDate = formData.orderDate;
        void loadVariantsForProduct(productId);
        void getProductById(productId)
          .then((prod: any) => {
            if (!prod) return;
            const resolved = resolveProductPriceForCustomer(prod, activePriceList, activeDate);
            const price = resolved.unitPrice;
            const rate = resolved.vatRate;
            const isVatInc = resolved.isVatInclusive;

            setFormData((prev) => {
              const details = prev.details.map((detail) => {
                if (detail.id !== detailId) return detail;
                const updated = {
                  ...detail,
                  unitPrice: price > 0 ? price : detail.unitPrice,
                  vatRate: !isNaN(rate) && rate >= 0 ? rate : detail.vatRate,
                  isVatInclusive: isVatInc,
                };
                const quantity = Number(updated.quantity ?? 0);
                const unitPrice = Number(updated.unitPrice ?? 0);
                const lineDiscount = (updated.discounts || []).reduce((sum, d) => sum + Number(d.discountAmount || 0), 0);
                const vatRate = Number(updated.vatRate ?? 0);
                const isVatInclusive = Boolean(updated.isVatInclusive);
                const vatResult = calculateLineVat(quantity, unitPrice, lineDiscount, vatRate, isVatInclusive);
                return {
                  ...updated,
                  vatTotal: vatResult.vatTotal,
                  lineTotal: vatResult.lineTotal,
                };
              });
              const totals = calculateDocumentTotals(details, prev.discounts || []);
              return {
                ...prev,
                details,
                subTotal: totals.subTotal,
                vatTotal: totals.vatTotal,
                totalAmount: totals.totalAmount,
              };
            });
          })
          .catch(() => {});
      }
    }

    setFormData((previous) => {
      const details = previous.details.map((detail) => {
        if (detail.id !== detailId) return detail;
        let updated = { ...detail, [key]: value };

        if (key === "quantity" && Number(detail.quotationQuantity ?? 0) > 0 && detail.sourceDiscounts) {
          updated = {
            ...updated,
            discounts: prorateLineDiscounts(
              detail.sourceDiscounts,
              Number(value ?? 0),
              Number(detail.quotationQuantity ?? 0),
            ),
          };
        }

        if (key === "product") {
          updated = { ...updated, variant: "", variantId: "", variantSku: "" };
        }

        if (key === "variantId" || key === "variant") {
          updated.variant = String(value);
          updated.variantId = String(value);
        }

        if (
          key === "quantity" ||
          key === "unitPrice" ||
          key === "discounts" ||
          key === "vatRate" ||
          key === "isVatInclusive"
        ) {
          const quantity = Number(updated.quantity ?? 0);
          const unitPrice = Number(updated.unitPrice ?? 0);
          const lineDiscount = (updated.discounts || []).reduce((sum, d) => sum + Number(d.discountAmount || 0), 0);
          const vatRate = Number(updated.vatRate ?? 0);
          const isVatInclusive = String(updated.isVatInclusive) === "true" || updated.isVatInclusive === true;

          const vatResult = calculateLineVat(quantity, unitPrice, lineDiscount, vatRate, isVatInclusive);
          return {
            ...updated,
            vatRate,
            isVatInclusive,
            vatTotal: vatResult.vatTotal,
            lineTotal: vatResult.lineTotal,
          };
        }
        return updated;
      });

      const docTotals = calculateDocumentTotals(details, previous.discounts);

      return {
        ...previous,
        details,
        subTotal: docTotals.subTotal,
        vatTotal: docTotals.vatTotal,
        totalAmount: docTotals.totalAmount,
      };
    });
  };

  const addDetail = () => {
    setFormData((previous) => ({
      ...previous,
      details: [...previous.details, createSalesOrderDetail(Date.now())],
    }));
  };

  const removeDetail = (detailId: number) => {
    setFormData((previous) => {
      const details = previous.details.filter((detail) => detail.id !== detailId);
      const safeDetails = details.length > 0 ? details : [createSalesOrderDetail(1)];
      const docTotals = calculateDocumentTotals(safeDetails, previous.discounts);

      return {
        ...previous,
        details: safeDetails,
        subTotal: docTotals.subTotal,
        vatTotal: docTotals.vatTotal,
        totalAmount: docTotals.totalAmount,
      };
    });
  };

  const validateBeforeSave = () => {
    const validDetails = formData.details.filter(isMeaningfulSalesOrderDetail);

    if (isReturnOrder && !String(formData.referenceOrder || "").trim()) {
      return "Select the original sales order before creating a return sales order.";
    }


    if (!validDetails.length) {
      return isReturnOrder
        ? "Enter a return quantity greater than zero for at least one product."
        : "Add at least one product line with a quantity greater than zero.";
    }

    if (!isReturnOrder && formData.salesQuotation) {
      for (const [index, detail] of formData.details.entries()) {
        const available = Number(detail.quotationAvailableQuantity ?? 0);
        const quantity = Number(detail.quantity ?? 0);
        if (quantity > available + 1e-9) {
          return `Line #${index + 1} order quantity (${quantity}) cannot exceed available quotation quantity (${available}).`;
        }
      }
    }

    return "";
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (isViewMode) {
      router.back();
      return;
    }

    const validationMessage = validateBeforeSave();
    if (validationMessage) {
      setErrorMessage(validationMessage);
      return;
    }

    try {
      setSaving(true);
      setErrorMessage("");
      setSuccessMessage("");

      const payload = buildSalesOrderPayload(formData);
      if (isEditMode && id) {
        await updateSalesOrder(id, payload);
      } else {
        await createSalesOrder(payload);
      }

      router.push("/sales/salesorder");
      router.refresh();
    } catch (error) {
      console.error("Failed to save sales order:", error);
      setErrorMessage(error instanceof Error ? error.message : "Failed to save sales order.");
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmReturnOrder = async () => {
    if (!id || !canConfirmReturnOrder) return;

    try {
      setConfirming(true);
      setErrorMessage("");
      setSuccessMessage("");
      await confirmSalesOrder(id);
      const refreshedOrder = await getSalesOrder(id);
      setFormData(refreshedOrder);
      setSuccessMessage("Return sales order confirmed successfully.");
      router.refresh();
    } catch (error) {
      console.error("Failed to confirm return sales order:", error);
      setErrorMessage(error instanceof Error ? error.message : "Failed to confirm return sales order.");
    } finally {
      setConfirming(false);
    }
  };

  const handleSubmitForApproval = async () => {
    if (!isViewMode) {
      const validationMessage = validateBeforeSave();
      if (validationMessage) {
        setErrorMessage(validationMessage);
        return;
      }
    }

    try {
      setSubmittingWorkflow(true);
      setErrorMessage("");
      setSuccessMessage("");

      let targetId: string | number | null = id;
      if (!isViewMode) {
        const payload = buildSalesOrderPayload(formData);
        if (isEditMode && id) {
          await updateSalesOrder(id, payload);
        } else {
          const created = (await createSalesOrder(payload)) as { id?: number | string } | undefined;
          targetId = created?.id ?? null;
        }
      }

      if (!targetId) {
        throw new Error("Could not determine Sales Order ID to submit for workflow approval.");
      }

      const submitted = await submitSalesOrderToWorkflow(targetId);
      const reloaded = await getSalesOrder(targetId);
      setFormData(reloaded);
      setSuccessMessage(
        `Sales Order ${submitted.orderNo || reloaded.orderNo || targetId} submitted to workflow${
          submitted.workflowInstanceId ? ` (Instance #${submitted.workflowInstanceId})` : ""
        } for approval.`,
      );

      if (mode === "create") {
        router.push("/sales/salesorder");
        router.refresh();
      }
    } catch (error) {
      console.error("Failed to submit sales order to workflow:", error);
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to submit sales order to workflow.",
      );
    } finally {
      setSubmittingWorkflow(false);
    }
  };

  const isHeaderFieldDisabled = (field: SalesOrderFieldConfig) => {
    if (field.readOnly || isViewMode || saving || confirming || loadingReferenceOrder) return true;
    if (field.key === "orderType" && isEditMode) return true;

    if (isReturnOrder) {
      if (["status", "customer", "warehouse", "salesQuotation", "totalAmount"].includes(field.key)) {
        return true;
      }
      if (field.key === "referenceOrder" && isEditMode) return true;
    }

    return false;
  };

  const isDetailFieldDisabled = (field: SalesOrderFieldConfig) => {
    if (field.readOnly || isViewMode || saving || confirming || loadingReferenceOrder) return true;

    if (isReturnOrder) {
      return field.key !== "quantity";
    }

    return false;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white p-10 font-sans">
        <div className="py-5">
          <div className="z-50 h-1 w-full overflow-hidden bg-gray-200">
            <div className="h-full animate-linear-loading bg-blue-100" />
          </div>
          <div className="animate-pulse py-20 text-center text-sm text-slate-400">
            Loading sales order...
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
          <p className="text-xs font-medium text-slate-500">{pageDescription}</p>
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

          {canConfirmReturnOrder && (
            <button
              type="button"
              onClick={handleConfirmReturnOrder}
              disabled={confirming || saving}
              className="flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2 text-xs font-bold uppercase text-white shadow-sm transition-all hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-70 hover:cursor-pointer"
            >
              <CheckCircle2 size={16} />
              {confirming ? "Confirming..." : "Confirm Return Order"}
            </button>
          )}

          {canSendToWorkflow && !isReturnOrder && (
            <button
              type="button"
              disabled={saving || confirming || submittingWorkflow || loadingReferenceOrder}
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
              disabled={saving || confirming || submittingWorkflow || loadingReferenceOrder}
              className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-70 hover:cursor-pointer"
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
          {Number(formData.workflowInstanceId) > 0 && (
            <button
              type="button"
              onClick={() => router.push("/workflow/my-tasks")}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1 text-xs font-bold uppercase text-white transition-all hover:bg-emerald-700 hover:cursor-pointer"
            >
              Open Workflow Inbox
              <ExternalLink size={12} />
            </button>
          )}
        </div>
      )}


      {loadingReferenceOrder && (
        <div className="mb-6 rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm font-medium text-blue-700">
          Loading original sales order details from the backend...
        </div>
      )}

      <div className="mx-auto grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <SalesFormSection
            title={isReturnOrder ? "Return Sales Order Header" : "Sales Order Header"}
            description={
              isReturnOrder
                ? "Select the original sales order. Customer, warehouse and product lines load from the backend."
                : "Main document information and customer/warehouse references."
            }
            fields={headerFields}
            formData={formData}
            isFieldDisabled={isHeaderFieldDisabled}
            onChange={updateForm}
          />

          <SalesDetailSection
            title={isReturnOrder ? "Return Order Lines" : "Order Lines"}
            description={
              isReturnOrder
                ? "Enter the return quantity for products loaded from the original sales order."
                : "Add ordered products and track shipped/returned quantities."
            }
            fields={lineFields}
            details={formData.details}
            variantsMap={variantsMap}
            canAddLines={!isReturnOrder && !isViewMode && !saving && !confirming}
            canRemoveLines={!isReturnOrder && !isViewMode && !saving && !confirming}
            isFieldDisabled={isDetailFieldDisabled}
            onAdd={addDetail}
            onRemove={removeDetail}
            onChange={updateDetail}
          />
        </div>

        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
            <div className="mb-6 flex items-center gap-2">
              <Package size={18} className="text-accent-blue" />
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Document Summary</h3>
            </div>
            <div className="space-y-3 text-xs leading-relaxed text-slate-500">
              <DocumentQuantitySummary details={formData.details.filter(isMeaningfulSalesOrderDetail)} quantityField="quantity" variant="sidebar" />
              <div className="flex items-center justify-between rounded-xl border border-blue-100 bg-blue-50/40 p-4">
                <span className="font-bold uppercase text-slate-500">Price List</span>
                <span className="font-bold text-accent-blue">{getPriceListDisplayLabel(selectedCustomerPriceList)}</span>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-4">
                <span className="font-bold uppercase text-slate-500">Type</span>
                <span className="font-black text-slate-900">{String(formData.orderType || "STANDARD").replaceAll("_", " ")}</span>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-4">
                <span className="font-bold uppercase text-slate-500">Status</span>
                <span className="font-black text-slate-900">{String(formData.status || "DRAFT").replaceAll("_", " ")}</span>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
                <div className="flex items-center justify-between">
                  <span className="font-bold uppercase tracking-wider text-slate-500">Workflow Approval</span>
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
                    : normalizedStatus === "CONFIRMED" || normalizedStatus === "SHIPPED" || normalizedStatus === "INVOICED"
                      ? "This sales order has been approved."
                      : normalizedStatus === "REJECTED"
                        ? "Rejected in workflow. Update and resubmit for approval."
                        : "Submit this sales order to start the SO_APPROVAL workflow."}
                </p>
                {Number(formData.workflowInstanceId) > 0 && (
                  <button
                    type="button"
                    onClick={() => router.push("/workflow/my-tasks")}
                    className="mt-2.5 inline-flex items-center gap-1 text-xs font-bold text-accent-blue hover:underline hover:cursor-pointer"
                  >
                    Go to Workflow Inbox
                    <ExternalLink size={12} />
                  </button>
                )}
              </div>
              <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-4">
                <span className="font-bold uppercase text-slate-500">Lines</span>
                <span className="font-black text-slate-900">
                  {formData.details.filter(isMeaningfulSalesOrderDetail).length}
                </span>
              </div>
              <div className="flex flex-col gap-2 rounded-xl border border-slate-100 bg-slate-50/50 p-4">
                <span className="font-bold uppercase text-slate-500">Global Discounts</span>
                <DiscountsManager
                  discounts={formData.discounts || []}
                  disabled={isViewMode || saving || confirming || loadingReferenceOrder}
                  onChange={(discounts) => updateForm("discounts", discounts)}
                />
              </div>
              <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-4">
                <span className="font-bold uppercase text-slate-500">Sub Total (Excl. VAT)</span>
                <span className="font-black text-slate-900">{formatCurrency(Number(formData.subTotal ?? 0))}</span>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-4">
                <span className="font-bold uppercase text-slate-500">Total VAT</span>
                <span className="font-black text-slate-900">{formatCurrency(Number(formData.vatTotal ?? 0))}</span>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-4">
                <span className="font-bold uppercase text-slate-500">{isReturnOrder ? "Return Total" : "Grand Total"}</span>
                <span className="font-black text-slate-900">{formatCurrency(Number(formData.totalAmount ?? 0))}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}

function SalesFormSection<T extends object>({
  title,
  description,
  fields,
  formData,
  isFieldDisabled,
  onChange,
}: {
  title: string;
  description?: string;
  fields: SalesOrderFieldConfig[];
  formData: T;
  isFieldDisabled: (field: SalesOrderFieldConfig) => boolean;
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
          <SalesField
            key={field.key}
            field={field}
            value={formData[field.key as keyof T]}
            disabled={isFieldDisabled(field)}
            onChange={(value) => onChange(field.key as keyof T, value as T[keyof T])}
          />
        ))}
      </div>
    </div>
  );
}

function SalesDetailSection({
  title,
  description,
  fields,
  details,
  variantsMap,
  canAddLines,
  canRemoveLines,
  isFieldDisabled,
  onAdd,
  onRemove,
  onChange,
}: {
  title: string;
  description: string;
  fields: SalesOrderFieldConfig[];
  details: SalesOrderDetailFormData[];
  variantsMap: Record<string, SalesOrderSelectOption[]>;
  canAddLines: boolean;
  canRemoveLines: boolean;
  isFieldDisabled: (field: SalesOrderFieldConfig) => boolean;
  onAdd: () => void;
  onRemove: (detailId: number) => void;
  onChange: <K extends keyof SalesOrderDetailFormData>(
    detailId: number,
    key: K,
    value: SalesOrderDetailFormData[K],
  ) => void;
}) {
  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
      <div className="mb-8 flex items-center justify-between gap-4 border-b border-slate-50 pb-4">
        <div className="flex items-center gap-2">
          <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
            <Package size={18} />
          </div>
          <div>
            <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">{title}</h3>
            <p className="text-xs text-slate-500">{description}</p>
          </div>
        </div>
        {canAddLines && (
          <button
            type="button"
            onClick={onAdd}
            className="flex items-center gap-2 rounded-lg bg-accent-blue px-4 py-2 text-xs font-bold uppercase text-white transition-all hover:bg-blue-700 hover:cursor-pointer"
          >
            <Plus size={14} /> Add Line
          </button>
        )}
      </div>

      <div className="space-y-5">
        {details.map((detail, index) => (
          <div key={detail.id} className="rounded-2xl border border-slate-100 bg-slate-50/40 p-5">
            <div className="mb-5 flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-widest text-slate-500">Line #{index + 1}</span>
              {canRemoveLines && details.length > 1 && (
                <button
                  type="button"
                  onClick={() => onRemove(detail.id)}
                  className="erp-delete-icon-button"
                >
                  <Trash2 size={16} />
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {fields.map((field) => (
                <React.Fragment key={field.key}>
                  <SalesField
                    field={field}
                    value={detail[field.key as keyof SalesOrderDetailFormData]}
                    disabled={isFieldDisabled(field)}
                    onChange={(value) =>
                      onChange(
                        detail.id,
                        field.key as keyof SalesOrderDetailFormData,
                        value as SalesOrderDetailFormData[keyof SalesOrderDetailFormData],
                      )
                    }
                  />
                  {field.key === "product" && (() => {
                    const productVariants = variantsMap[detail.product] || [];
                    const currentVariant = String(detail.variantId || detail.variant || "");
                    const shouldShow = productVariants.length > 0 || Boolean(currentVariant);
                    if (!shouldShow) return null;

                    const options = [...productVariants];
                    if (currentVariant && !options.some((o) => o.value === currentVariant)) {
                      options.unshift({
                        value: currentVariant,
                        label: detail.variantSku ? `${detail.variantSku} (Variant #${currentVariant})` : `Variant #${currentVariant}`,
                      });
                    }

                    return (
                      <SalesField
                        field={{
                          key: "variantId",
                          label: "Variant",
                          type: "select",
                          searchable: true,
                          options,
                        }}
                        value={currentVariant}
                        disabled={isFieldDisabled({ key: "product", label: "Product", type: "select" })}
                        onChange={(value) => {
                          onChange(detail.id, "variantId", String(value));
                        }}
                      />
                    );
                  })()}
                </React.Fragment>
              ))}
            </div>

            <div className="mt-5 rounded-xl border border-slate-200 bg-white p-4">
              <span className="mb-2 block text-xs font-bold uppercase text-slate-500">Line Discounts</span>
              <DiscountsManager
                discounts={detail.discounts || []}
                disabled={
                  isFieldDisabled({ key: "quantity", label: "Mock", type: "number" }) ||
                  Boolean(detail.sourceDiscounts?.length)
                }
                onChange={(discounts) => onChange(detail.id, "discounts", discounts)}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function SalesField({
  field,
  value,
  disabled,
  onChange,
}: {
  field: SalesOrderFieldConfig;
  value: unknown;
  disabled: boolean;
  onChange: (value: string | number) => void;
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
              value={String(value ?? "")}
              onChange={(event) => onChange(event.target.value)}
              className={`${inputClasses} appearance-none pr-10`}
            >
              <option value="">Select {field.label}</option>
              {field.options?.map((option) => (
                <option key={option.value} value={option.value}>
                  {field.key === "referenceOrder" && option.meta ? `${option.label} — ${option.meta}` : option.label}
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
                  {field.key === "referenceOrder" && option.meta ? `${option.label} — ${option.meta}` : option.label}
                </option>
              ))}
            </select>
          )}
          <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
        </div>
      ) : field.type === "textarea" ? (
        <textarea
          disabled={disabled}
          value={String(value ?? "")}
          onChange={(event) => onChange(event.target.value)}
          placeholder={field.placeholder ?? `Enter ${field.label.toLowerCase()}`}
          rows={3}
          className={inputClasses}
        />
      ) : (
        <input
          type={field.type}
          disabled={disabled}
          min={field.type === "number" ? 0 : undefined}
          step={field.type === "number" ? "any" : undefined}
          value={String(value ?? "")}
          onChange={(event) =>
            onChange(field.type === "number" ? Number(event.target.value) : event.target.value)
          }
          placeholder={field.placeholder ?? `Enter ${field.label.toLowerCase()}`}
          className={inputClasses}
        />
      )}
    </div>
  );
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 0,
  }).format(value);
}
