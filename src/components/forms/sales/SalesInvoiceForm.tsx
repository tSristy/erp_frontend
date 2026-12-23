"use client";
import DocumentQuantitySummary from "@/components/transactions/DocumentQuantitySummary";
import SearchableSelect from "@/components/ui/SearchableSelect";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, ChevronDown, Package, Plus, RotateCcw, Save, Trash2, Undo2, Printer, FileText } from "lucide-react";
import type { DiscountDetailFormData, SalesInvoiceDetailFormData, SalesInvoiceFieldConfig, SalesInvoiceFormData, SalesInvoiceSelectOption } from "@/types/sales/sales-invoice";
import { buildSalesInvoicePayload, createSalesInvoice, createSalesInvoiceCreditMemo, createSalesInvoiceDetail, emptySalesInvoiceFormData, fetchNextInvoiceNo, fetchSalesInvoiceDependencyOptions, getSalesInvoice, postSalesInvoice, updateSalesInvoice } from "@/services/sales/sales-invoice-service";
import { getDelivery } from "@/services/sales/delivery-service";
import { getSalesOrder } from "@/services/sales/sales-order-service";
import type { SalesOrderFormData } from "@/types/sales/sales-order";
import { getProductById } from "@/services/inventory/product-service";
import { calculateLineVat, calculateDocumentTotals } from "@/utils/vat-calculator";
import { getPriceListDisplayLabel, resolveProductPriceForCustomer } from "@/utils/product-pricing";
import { prorateLineDiscounts, remainingQuantity } from "@/utils/sales-allocation";
import DiscountsManager from "./DiscountsManager";

type SalesFormMode = "create" | "edit" | "view";

type SalesInvoiceFormProps = {
  mode?: SalesFormMode;
  id?: string | null;
};

type SelectOptionsState = {
  customers: SalesInvoiceSelectOption[];
  warehouses: SalesInvoiceSelectOption[];
  products: SalesInvoiceSelectOption[];
  salesOrders: SalesInvoiceSelectOption[];
  deliveryNotes: SalesInvoiceSelectOption[];
  inboundReturnDeliveries: SalesInvoiceSelectOption[];
  deliveryNoteDetails: SalesInvoiceSelectOption[];
};

function formatVariantOptions(variants: unknown[] = []): SalesInvoiceSelectOption[] {
  return variants.map((v) => {
    const record = (v || {}) as Record<string, unknown>;
    const id = String(record.id ?? "");
    const sku = String(record.sku ?? id);
    const attributes = Array.isArray(record.attributeValues)
      ? record.attributeValues
          .map((a: unknown) => {
            const attr = (a || {}) as Record<string, unknown>;
            return attr.value || attr.attributeValue || "";
          })
          .filter(Boolean)
          .join(" / ")
      : "";
    const label = [sku, attributes].filter(Boolean).join(" - ");
    return { value: id, label: label || `Variant #${id}` };
  });
}

const invoiceStatusOptions: SalesInvoiceSelectOption[] = [
  { value: "DRAFT", label: "Draft" },
  { value: "POSTED", label: "Posted" },
  { value: "PAID", label: "Paid" },
  { value: "CANCELLED", label: "Cancelled" },
];

const invoiceTypeOptions: SalesInvoiceSelectOption[] = [
  { value: "INVOICE", label: "Invoice" },
  { value: "CREDIT_MEMO", label: "Credit Memo" },
];

const salesChannelOptions: SalesInvoiceSelectOption[] = [
  { value: "B2B", label: "B2B" },
  { value: "B2C", label: "B2C" },
  { value: "RETAIL", label: "Retail" },
  { value: "ECOMMERCE", label: "E-Commerce" },
];

const emptySelectOptions: SelectOptionsState = {
  customers: [],
  warehouses: [],
  products: [],
  salesOrders: [],
  deliveryNotes: [],
  inboundReturnDeliveries: [],
  deliveryNoteDetails: [],
};

function mergeSalesInvoiceOptions(
  primary: SalesInvoiceSelectOption[],
  preserved: SalesInvoiceSelectOption[],
) {
  const merged = [...primary];
  const existingValues = new Set(primary.map((option) => String(option.value)));

  preserved.forEach((option) => {
    if (!existingValues.has(String(option.value))) {
      merged.push(option);
    }
  });

  return merged;
}

function isMeaningfulInvoiceDeliveryDetail(detail: {
  product?: string;
  quantity?: number;
  unitCost?: number;
}) {
  return Boolean(detail.product && Number(detail.quantity ?? 0) > 0);
}

function isCreditMemoType(invoiceType: string) {
  return String(invoiceType || "").toUpperCase() === "CREDIT_MEMO";
}

function isPostedInvoiceStatus(status: string) {
  return ["POSTED", "PAID", "CANCELLED"].includes(String(status || "").toUpperCase());
}

function isEligibleInboundReturnStatus(status: string) {
  return ["CONFIRMED", "SHIPPED"].includes(
    String(status || "").toUpperCase(),
  );
}

function validateCreditMemo(
  formData: SalesInvoiceFormData,
  inboundReturnDeliveries: SalesInvoiceSelectOption[],
  isEditMode: boolean,
) {
  if (!isCreditMemoType(String(formData.invoiceType))) return "";

  if (!isEditMode) {
    if (!formData.deliveryNote) return "Select a confirmed Inbound Return Delivery.";

    const selectedDelivery = inboundReturnDeliveries.find(
      (option) => String(option.value) === String(formData.deliveryNote),
    );

    if (!selectedDelivery) {
      return "Select a confirmed Inbound Return Delivery from the backend list.";
    }

    if (
      String(selectedDelivery.deliveryType).toUpperCase() !== "INBOUND_RETURN" ||
      !isEligibleInboundReturnStatus(String(selectedDelivery.status))
    ) {
      return "Credit Memo must use a confirmed Inbound Return Delivery.";
    }
  }

  const validLines = formData.details.filter(
    (detail) => Boolean(detail.product) && Number(detail.quantity ?? 0) > 0,
  );

  if (!validLines.length) {
    return "The Credit Memo has no positive line quantity to credit.";
  }

  return "";
}

type CreditMemoContext = {
  invoice: SalesInvoiceFormData;
  inboundReturnDeliveryOption?: SalesInvoiceSelectOption;
};

async function hydrateCreditMemoInvoice(
  invoice: SalesInvoiceFormData,
): Promise<CreditMemoContext> {
  if (!isCreditMemoType(String(invoice.invoiceType)) || !invoice.deliveryNote) {
    return { invoice };
  }

  const delivery = await getDelivery(invoice.deliveryNote);
  const deliveryDetailsById = new Map(
    delivery.details
      .filter((detail) => detail.apiId !== undefined && detail.apiId !== "")
      .map((detail) => [String(detail.apiId), detail]),
  );

  return {
    invoice: {
      ...invoice,
      customer: invoice.customer || delivery.customer,
      warehouse: invoice.warehouse || delivery.warehouse,
      details: invoice.details.map((detail) => {
        const sourceDetail = deliveryDetailsById.get(
          String(detail.deliveryNoteDetail || ""),
        );

        return {
          ...detail,
          productName: detail.productName || sourceDetail?.productName,
        };
      }),
    },
    inboundReturnDeliveryOption: {
      value: String(invoice.deliveryNote),
      label: delivery.deliveryNo || String(invoice.deliveryNote),
      meta: [delivery.customer, delivery.status].filter(Boolean).join(" · "),
      deliveryType: String(delivery.deliveryType),
      status: String(delivery.status),
    },
  };
}

export default function SalesInvoiceForm({ mode = "create", id = null }: SalesInvoiceFormProps) {
  const router = useRouter();
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";
  const [formData, setFormData] = useState<SalesInvoiceFormData>(emptySalesInvoiceFormData);
  const [selectOptions, setSelectOptions] = useState<SelectOptionsState>(emptySelectOptions);
  const [variantsMap, setVariantsMap] = useState<Record<string, SalesInvoiceSelectOption[]>>({});
  const [loading, setLoading] = useState(isEditMode || isViewMode);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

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
        }),
      );
      setVariantsMap((previous) => {
        const next = { ...previous };
        for (const { productId, opts } of results) {
          next[productId] = opts;
        }
        return next;
      });
    } catch (err) {
      console.error("Failed to load variants for products", productIds, err);
    }
  };

  const isCreditMemo = isCreditMemoType(String(formData.invoiceType));
  const canPostInvoice =
    Boolean(id) &&
    (isEditMode || isViewMode) &&
    !isPostedInvoiceStatus(String(formData.status));

  const pageTitle = useMemo(() => {
    if (isViewMode) return isCreditMemo ? "View Credit Memo" : "View Sales Invoice";
    if (isEditMode) return isCreditMemo ? "Edit Credit Memo" : "Edit Sales Invoice";
    return isCreditMemo ? "Create Credit Memo" : "Create New Sales Invoice";
  }, [isCreditMemo, isEditMode, isViewMode]);

  const matchingOutboundDeliveries = useMemo(() => {
    if (!formData.salesOrder) return [];
    return selectOptions.deliveryNotes.filter(
      (opt) => String(opt.salesOrderId || "") === String(formData.salesOrder),
    );
  }, [formData.salesOrder, selectOptions.deliveryNotes]);

  const isDeliveryNoteRequiredForOrder = !isCreditMemo && Boolean(formData.salesOrder) && matchingOutboundDeliveries.length === 1;
  const selectedDeliveryNoteIds = useMemo(() => {
    const ids = Array.isArray(formData.deliveryNoteIds) ? formData.deliveryNoteIds.map(String).filter(Boolean) : [];
    if (ids.length > 0) return ids;
    return formData.deliveryNote ? [String(formData.deliveryNote)] : [];
  }, [formData.deliveryNoteIds, formData.deliveryNote]);

  const headerFields = useMemo<SalesInvoiceFieldConfig[]>(() => {
    const filteredOutboundDeliveries = formData.salesOrder
      ? selectOptions.deliveryNotes.filter(
          (opt) =>
            String(opt.salesOrderId || "") === String(formData.salesOrder) ||
            (formData.deliveryNote && String(opt.value) === String(formData.deliveryNote)),
        )
      : formData.deliveryNote
        ? selectOptions.deliveryNotes.filter(
            (opt) => String(opt.value) === String(formData.deliveryNote),
          )
        : [];

    const deliveryOptions = isCreditMemo
      ? selectOptions.inboundReturnDeliveries
      : filteredOutboundDeliveries;

    const primaryFields: SalesInvoiceFieldConfig[] = isCreditMemo
      ? [
          {
            key: "deliveryNote",
            label: "Confirmed Inbound Return Delivery",
            type: "select",
            searchable: true,
            options: deliveryOptions,
            required: true,
            colSpan: "full",
          },
        ]
      : [
          {
            key: "salesOrder",
            label: "Sales Order *",
            type: "select",
            searchable: true,
            options: selectOptions.salesOrders,
            required: true,
            colSpan: "full",
          },
          {
            key: "deliveryNote",
            label: formData.salesOrder
              ? filteredOutboundDeliveries.length === 1
                ? "Delivery Note * (Required — 1 available for selected Sales Order)"
                : filteredOutboundDeliveries.length > 1
                  ? `Delivery Note (${selectedDeliveryNoteIds.length} of ${filteredOutboundDeliveries.length} selected below — or pick 1 here)`
                  : "Delivery Note (Optional — Invoice-First mode; create Delivery Note later)"
              : "Delivery Note (Select Sales Order first)",
            type: "select",
            searchable: true,
            options: deliveryOptions,
            required: isDeliveryNoteRequiredForOrder,
            colSpan: "full",
            readOnly: (!formData.salesOrder && !formData.deliveryNote) || filteredOutboundDeliveries.length > 1,
          },
        ];

    return [
      ...primaryFields,
      {
        key: "invoiceNo",
        label: "Invoice No",
        type: "text",
        colSpan: "full",
        placeholder: "Leave empty to auto-generate (e.g. INV-00001)",
      },
      { key: "invoiceDate", label: "Invoice Date", type: "date", required: true },
      { key: "dueDate", label: "Due Date", type: "date" },
      {
        key: "status",
        label: "Status",
        type: "select",
        options: invoiceStatusOptions,
        readOnly: isCreditMemo,
      },
      {
        key: "salesChannel",
        label: "Sales Channel",
        type: "select",
        options: salesChannelOptions,
        readOnly: isCreditMemo,
      },
      {
        key: "invoiceType",
        label: "Invoice Type",
        type: "select",
        options: invoiceTypeOptions,
        readOnly: isCreditMemo && (isEditMode || isViewMode),
      },
      {
        key: "customer",
        label: "Customer",
        type: "select", searchable: true,
        options: selectOptions.customers,
        readOnly: isCreditMemo,
      },
      {
        key: "warehouse",
        label: "Warehouse",
        type: "select", searchable: true,
        options: selectOptions.warehouses,
        readOnly: isCreditMemo,
      },
      {
        key: "subTotal",
        label: isCreditMemo ? "Credit Sub Total (Excl. VAT)" : "Sub Total (Excl. VAT)",
        type: "number",
        readOnly: true,
      },
      {
        key: "vatTotal",
        label: isCreditMemo ? "Credit Total VAT" : "Total VAT",
        type: "number",
        readOnly: true,
      },
      {
        key: "totalAmount",
        label: isCreditMemo ? "Credit Amount" : "Grand Total",
        type: "number",
        readOnly: true,
      },
      { key: "remarks", label: "Remarks", type: "textarea", colSpan: "full" },
    ];
  }, [
    formData.deliveryNote,
    formData.salesOrder,
    isCreditMemo,
    isDeliveryNoteRequiredForOrder,
    isEditMode,
    isViewMode,
    selectedDeliveryNoteIds.length,
    selectOptions.customers,
    selectOptions.deliveryNotes,
    selectOptions.inboundReturnDeliveries,
    selectOptions.salesOrders,
    selectOptions.warehouses,
  ]);

  const lineFields = useMemo<SalesInvoiceFieldConfig[]>(() => [
    {
      key: "product",
      label: "Product",
      type: "select", searchable: true,
      options: selectOptions.products,
      readOnly: isCreditMemo || Boolean(formData.salesOrder),
    },
    ...(!isCreditMemo && formData.salesOrder
      ? [
          { key: "sourceQuantity", label: selectedDeliveryNoteIds.length > 0 ? "Delivered Qty" : "Order Qty", type: "number", readOnly: true } as SalesInvoiceFieldConfig,
          { key: "invoicedQuantity", label: "Previously Invoiced", type: "number", readOnly: true } as SalesInvoiceFieldConfig,
          { key: "availableQuantity", label: "Available Invoice Qty", type: "number", readOnly: true } as SalesInvoiceFieldConfig,
        ]
      : []),
    {
      key: "quantity",
      label: isCreditMemo ? "Returned Quantity" : "Invoice Qty",
      type: "number",
      readOnly: isCreditMemo,
    },
    {
      key: "unitPrice",
      label: "Unit Price",
      type: "number",
      readOnly: isCreditMemo,
    },
    {
      key: "vatRate",
      label: "VAT Rate (%)",
      type: "number",
      placeholder: "e.g. 15",
      readOnly: isCreditMemo,
    },
    {
      key: "isVatInclusive",
      label: "VAT Inclusive",
      type: "select",
      options: [
        { value: "false", label: "No (Exclusive - Added on Top)" },
        { value: "true", label: "Yes (Inclusive - Inside Price)" },
      ],
      readOnly: isCreditMemo,
    },
    { key: "vatTotal", label: "VAT Amount", type: "number", readOnly: true },
    { key: "lineTotal", label: isCreditMemo ? "Credit Line Total" : "Line Total", type: "number", readOnly: true },
  ], [formData.deliveryNote, formData.salesOrder, isCreditMemo, selectOptions.products]);

  useEffect(() => {
    let cancelled = false;

    async function loadDependencies() {
      try {
        const options = await fetchSalesInvoiceDependencyOptions();
        if (!cancelled) {
          setSelectOptions((previous) => ({
            ...options,
            inboundReturnDeliveries: mergeSalesInvoiceOptions(
              options.inboundReturnDeliveries,
              previous.inboundReturnDeliveries,
            ),
            deliveryNoteDetails: mergeSalesInvoiceOptions(
              options.deliveryNoteDetails,
              previous.deliveryNoteDetails,
            ),
          }));
        }
      } catch (error) {
        console.error("Failed to load sales invoice dropdowns:", error);
        if (!cancelled) {
          setErrorMessage(error instanceof Error ? error.message : "Failed to load sales invoice dropdowns.");
        }
      }
    }

    loadDependencies();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadSalesInvoice() {
      if ((!isEditMode && !isViewMode) || !id) {
        setLoading(false);
        try {
          const nextNo = await fetchNextInvoiceNo();
          if (!cancelled && nextNo) {
            setFormData({
              ...emptySalesInvoiceFormData,
              invoiceNo: nextNo,
              details: [createSalesInvoiceDetail(1)],
            });
            return;
          }
        } catch {
          // ignore
        }
        if (!cancelled) {
          setFormData({ ...emptySalesInvoiceFormData, details: [createSalesInvoiceDetail(1)] });
        }
        return;
      }

      try {
        setLoading(true);
        setErrorMessage("");
        const invoice = await getSalesInvoice(id);
        let context: CreditMemoContext = { invoice };

        try {
          context = await hydrateCreditMemoInvoice(invoice);
        } catch (sourceError) {
          console.error("Failed to load Inbound Return Delivery context:", sourceError);
        }

        if (!cancelled) {
          if (context.inboundReturnDeliveryOption) {
            setSelectOptions((previous) => ({
              ...previous,
              inboundReturnDeliveries: mergeSalesInvoiceOptions(
                previous.inboundReturnDeliveries,
                [context.inboundReturnDeliveryOption as SalesInvoiceSelectOption],
              ),
            }));
          }

          let hydratedInvoice = context.invoice;
          if (!hydratedInvoice.salesOrder && hydratedInvoice.deliveryNote) {
            try {
              const linkedDelivery = await getDelivery(hydratedInvoice.deliveryNote);
              if (linkedDelivery.salesOrder) {
                hydratedInvoice = {
                  ...hydratedInvoice,
                  salesOrder: String(linkedDelivery.salesOrder),
                };
              }
            } catch {
              // ignore
            }
          }

          if (
            hydratedInvoice.salesOrder &&
            !isCreditMemoType(String(hydratedInvoice.invoiceType)) &&
            hydratedInvoice.details.some((d) => Number(d.sourceQuantity ?? 0) === 0)
          ) {
            try {
              const so = await getSalesOrder(hydratedInvoice.salesOrder);
              hydratedInvoice = {
                ...hydratedInvoice,
                details: hydratedInvoice.details.map((d) => {
                  if (Number(d.sourceQuantity ?? 0) > 0) return d;
                  const matchedSod = so.details.find(
                    (sod) =>
                      (d.salesOrderDetail && String(sod.apiId ?? sod.id) === String(d.salesOrderDetail)) ||
                      String(sod.product) === String(d.product),
                  );
                  if (!matchedSod) return d;
                  const orderQty = Number(matchedSod.quantity ?? 0);
                  const totalInv = Number(matchedSod.invoicedQuantity ?? 0);
                  const prevInv = Math.max(0, totalInv - Number(d.quantity ?? 0));
                  const availQty = Math.max(0, orderQty - prevInv);
                  return {
                    ...d,
                    salesOrderDetail: d.salesOrderDetail || String(matchedSod.apiId ?? ""),
                    sourceQuantity: orderQty,
                    invoicedQuantity: prevInv,
                    availableQuantity: availQty,
                  };
                }),
              };
            } catch {
              // ignore
            }
          }

          setFormData(hydratedInvoice);
          const pids = hydratedInvoice.details.map((d) => String(d.product)).filter(Boolean);
          void loadVariantsForProducts(pids);
        }
      } catch (error) {
        console.error("Failed to load sales invoice:", error);
        if (!cancelled) {
          setErrorMessage(error instanceof Error ? error.message : "Failed to load sales invoice.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadSalesInvoice();

    return () => {
      cancelled = true;
    };
  }, [id, isEditMode, isViewMode]);

  const applySalesOrderToInvoice = async (salesOrderId: string) => {
    const selectedSalesOrderId = salesOrderId.trim();
    if (!selectedSalesOrderId) return;

    try {
      setErrorMessage("");
      const salesOrder = await getSalesOrder(selectedSalesOrderId);
      const sourceDetails = (salesOrder.details || []).filter((d) =>
        Boolean(d.product && Number(d.quantity ?? 0) > 0),
      );

      const invoiceDetails: SalesInvoiceDetailFormData[] = sourceDetails.map((soDetail, index) => {
        const orderedQty = Number(soDetail.quantity ?? 0);
        const alreadyInvoicedQty = Number(soDetail.invoicedQuantity ?? 0);
        const remainingQty = remainingQuantity(orderedQty, alreadyInvoicedQty);
        const invoiceQty = remainingQty;
        const unitPrice = Number(soDetail.unitPrice ?? 0);
        const sourceDiscounts: DiscountDetailFormData[] = Array.isArray(soDetail.discounts)
          ? soDetail.discounts.map((d, dIdx) => ({
              id: Date.now() + index * 100 + dIdx,
              discountName: String(d.discountName ?? ""),
              discountAmount: Number(d.discountAmount ?? 0),
            }))
          : [];
        const lineDiscounts = prorateLineDiscounts(sourceDiscounts, invoiceQty, orderedQty);
        const totalLineDiscount = lineDiscounts.reduce(
          (sum, d) => sum + Number(d.discountAmount || 0),
          0,
        );
        const vatRate =
          soDetail.vatRate !== undefined && soDetail.vatRate !== null
            ? Number(soDetail.vatRate)
            : 0;
        const isVatInclusive = Boolean(soDetail.isVatInclusive);
        const vatResult = calculateLineVat(
          invoiceQty,
          unitPrice,
          totalLineDiscount,
          vatRate,
          isVatInclusive,
        );
        const variantId = String(soDetail.variantId || soDetail.variant || "");
        const variantSku = soDetail.variantSku || "";

        return {
          id: Date.now() + index,
          salesOrderDetail: String(soDetail.apiId ?? soDetail.id ?? ""),
          deliveryNoteDetail: "",
          product: String(soDetail.product || ""),
          productName: soDetail.productName,
          variant: variantId,
          variantId,
          variantSku,
          quantity: invoiceQty,
          sourceQuantity: orderedQty,
          invoicedQuantity: alreadyInvoicedQty,
          availableQuantity: remainingQty,
          discountBaseQuantity: orderedQty,
          sourceDiscounts,
          unitPrice,
          vatRate,
          isVatInclusive,
          vatTotal: vatResult.vatTotal,
          discounts: lineDiscounts,
          lineTotal: vatResult.lineTotal,
        };
      });

      const pids = Array.from(
        new Set(invoiceDetails.map((d) => String(d.product)).filter(Boolean)),
      );
      await loadVariantsForProducts(pids);

      setFormData((previous) => {
        if (String(previous.salesOrder || "") !== selectedSalesOrderId) return previous;

        const globalDiscounts: DiscountDetailFormData[] =
          Array.isArray(salesOrder.discounts) && salesOrder.discounts.length > 0
            ? salesOrder.discounts.map((d, dIdx) => ({
                id: Date.now() + dIdx,
                discountName: String(d.discountName ?? ""),
                discountAmount: Number(d.discountAmount ?? 0),
              }))
            : [];

        const details = invoiceDetails.length
          ? invoiceDetails
          : [createSalesInvoiceDetail(Date.now())];
        const docTotals = calculateDocumentTotals(details, globalDiscounts);

        return {
          ...previous,
          salesOrder: selectedSalesOrderId,
          salesOrderNo: salesOrder.orderNo || previous.salesOrderNo,
          salesChannel: salesOrder.salesChannel || previous.salesChannel || "B2C",
          customer: salesOrder.customer || previous.customer,
          warehouse: salesOrder.warehouse || previous.warehouse,
          discounts: globalDiscounts,
          subTotal: docTotals.subTotal,
          vatTotal: docTotals.vatTotal,
          totalAmount: docTotals.totalAmount,
          details,
        };
      });
    } catch (error) {
      console.error("Failed to load sales order details:", error);
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to load selected sales order details.",
      );
    }
  };

  const applyDeliveryToInvoice = async (
    deliveryId: string,
    invoiceType: string,
    explicitSalesOrderId?: string,
  ) => {
    const selectedDeliveryId = deliveryId.trim();
    if (!selectedDeliveryId) return;

    const creditMemoMode = isCreditMemoType(invoiceType);

    try {
      setErrorMessage("");
      const delivery = await getDelivery(selectedDeliveryId);
      const deliveryType = String(delivery.deliveryType || "").toUpperCase();
      const deliveryStatus = String(delivery.status || "").toUpperCase();

      if (
        creditMemoMode &&
        (deliveryType !== "INBOUND_RETURN" ||
          !isEligibleInboundReturnStatus(deliveryStatus))
      ) {
        setErrorMessage("Credit Memo requires a confirmed Inbound Return Delivery.");
        return;
      }

      let salesOrder: SalesOrderFormData | null = null;
      const resolvedSalesOrderId = String(
        delivery.salesOrder || explicitSalesOrderId || formData.salesOrder || "",
      ).trim();
      if (resolvedSalesOrderId) {
        try {
          salesOrder = await getSalesOrder(resolvedSalesOrderId);
        } catch (soError) {
          console.warn("Could not load linked sales order:", soError);
        }
      }

      const resolvedSalesChannel =
        (delivery.salesChannel && delivery.salesChannel !== "B2C")
          ? delivery.salesChannel
          : (salesOrder?.salesChannel || delivery.salesChannel || "B2C");

      const sourceDetails = delivery.details.filter(isMeaningfulInvoiceDeliveryDetail);
      const deliveryDetails: SalesInvoiceDetailFormData[] = sourceDetails.map((detail, index) => {
        const deliveredQuantity = Number(detail.quantity ?? 0);
        const soDetail = salesOrder?.details?.find(
          (d) =>
            (detail.salesOrderDetail && (String(d.apiId ?? "") === String(detail.salesOrderDetail) || String(d.id ?? "") === String(detail.salesOrderDetail))) ||
            String(d.product ?? "") === String(detail.product ?? "")
        );
        const rawDndInvoiced = Number(detail.invoicedQuantity ?? 0);
        const rawSodInvoiced = Number(soDetail?.invoicedQuantity ?? 0);
        const invoicedQuantity = rawDndInvoiced > 0 ? rawDndInvoiced : Math.min(deliveredQuantity, rawSodInvoiced);
        const availableInvoiceQuantity = remainingQuantity(deliveredQuantity, invoicedQuantity);
        const invoiceQuantity = creditMemoMode
            ? deliveredQuantity
            : availableInvoiceQuantity;

        const detailRec = detail as unknown as Record<string, unknown>;
        const unitPrice =
          soDetail?.unitPrice !== undefined && soDetail?.unitPrice !== null
            ? Number(soDetail.unitPrice)
            : Number(detailRec.unitPrice ?? detail.unitCost ?? 0);

        const sourceDiscounts: DiscountDetailFormData[] = Array.isArray(soDetail?.discounts)
          ? soDetail.discounts.map((d, dIdx: number) => ({
              id: Date.now() + index * 100 + dIdx,
              discountName: String(d.discountName ?? ""),
              discountAmount: Number(d.discountAmount ?? 0),
            }))
          : [];
        const discountBaseQuantity = Number(soDetail?.quantity ?? deliveredQuantity);
        const lineDiscounts = creditMemoMode
          ? sourceDiscounts
          : prorateLineDiscounts(sourceDiscounts, invoiceQuantity, discountBaseQuantity);
        const totalLineDiscount = lineDiscounts.reduce((sum, d) => sum + Number(d.discountAmount || 0), 0);
        const soVatRate = soDetail?.vatRate !== undefined && soDetail?.vatRate !== null ? Number(soDetail.vatRate) : undefined;
        const soVatInclusive = soDetail?.isVatInclusive !== undefined && soDetail?.isVatInclusive !== null ? Boolean(soDetail.isVatInclusive) : undefined;
        const vatRate = soVatRate !== undefined ? soVatRate : (Number(detailRec.vatRate ?? 0) || 0);
        const isVatInclusive = soVatInclusive !== undefined ? soVatInclusive : Boolean(detailRec.isVatInclusive);

        const vatResult = calculateLineVat(invoiceQuantity, unitPrice, totalLineDiscount, vatRate, isVatInclusive);
        const lineTotal = vatResult.lineTotal;
        const vatTotal = vatResult.vatTotal;

        const variantId = String(detail.variantId || detail.variant || soDetail?.variantId || soDetail?.variant || "");
        const variantSku = detail.variantSku || soDetail?.variantSku || "";

        return {
          id: Date.now() + index,
          salesOrderDetail: String(detail.salesOrderDetail || soDetail?.apiId || soDetail?.id || ""),
          deliveryNoteDetail: String(detail.apiId ?? ""),
          product: detail.product,
          productName: detail.productName || soDetail?.productName,
          variant: variantId,
          variantId,
          variantSku,
          quantity: invoiceQuantity,
          sourceQuantity: deliveredQuantity,
          invoicedQuantity,
          availableQuantity: creditMemoMode ? deliveredQuantity : availableInvoiceQuantity,
          discountBaseQuantity,
          sourceDiscounts,
          unitPrice,
          vatRate,
          isVatInclusive,
          vatTotal,
          discounts: lineDiscounts,
          lineTotal,
        };
      });

      if (!deliveryDetails.length) {
        setErrorMessage(
          creditMemoMode
            ? "Selected Inbound Return Delivery has no returned line details from the backend."
            : "Selected delivery note has no line details from the backend. Please check GET /api/v1/sales/deliveries/{id} returns details.",
        );
      }

      const pids = Array.from(new Set(deliveryDetails.map((d) => String(d.product)).filter(Boolean)));
      await loadVariantsForProducts(pids);

      const deliveryDetailOptions = sourceDetails
        .map((detail, index) => ({
          value: String(detail.apiId ?? ""),
          label: `${delivery.deliveryNo || "Delivery"} / ${detail.productName || `Line ${index + 1}`}`,
          meta: creditMemoMode
            ? `Returned Qty: ${Number(detail.quantity ?? 0)}`
            : `Delivered ${Number(detail.quantity ?? 0)} · Invoiced ${Number(detail.invoicedQuantity ?? 0)} · Available ${remainingQuantity(Number(detail.quantity ?? 0), Number(detail.invoicedQuantity ?? 0))}`,
          deliveryType,
          status: deliveryStatus,
        }))
        .filter((option) => option.value);

      if (deliveryDetailOptions.length) {
        setSelectOptions((previous) => {
          const existingValues = new Set(previous.deliveryNoteDetails.map((option) => option.value));
          const nextOptions = deliveryDetailOptions.filter((option) => !existingValues.has(option.value));
          return nextOptions.length
            ? { ...previous, deliveryNoteDetails: [...previous.deliveryNoteDetails, ...nextOptions] }
            : previous;
        });
      }

      setFormData((previous) => {
        if (String(previous.deliveryNote || "") !== selectedDeliveryId) return previous;

        const globalDiscounts: DiscountDetailFormData[] = Array.isArray(salesOrder?.discounts) && salesOrder.discounts.length > 0
          ? salesOrder.discounts.map((d, dIdx: number) => ({
              id: Date.now() + dIdx,
              discountName: String(d.discountName ?? ""),
              discountAmount: Number(d.discountAmount ?? 0),
            }))
          : previous.discounts || [];

        const details = deliveryDetails.length
          ? deliveryDetails
          : [createSalesInvoiceDetail(Date.now())];
        const docTotals = calculateDocumentTotals(details, globalDiscounts);

        return {
          ...previous,
          salesOrder: previous.salesOrder || resolvedSalesOrderId,
          salesOrderNo: salesOrder?.orderNo || previous.salesOrderNo,
          deliveryNoteIds: [selectedDeliveryId],
          deliveryNoteNos: delivery.deliveryNo ? [delivery.deliveryNo] : previous.deliveryNoteNos,
          salesChannel: resolvedSalesChannel,
          customer: delivery.customer || salesOrder?.customer || previous.customer,
          warehouse: delivery.warehouse || salesOrder?.warehouse || previous.warehouse,
          discounts: globalDiscounts,
          subTotal: docTotals.subTotal,
          vatTotal: docTotals.vatTotal,
          totalAmount: docTotals.totalAmount,
          details,
        };
      });
    } catch (error) {
      console.error("Failed to load delivery note details:", error);
      setErrorMessage(error instanceof Error ? error.message : "Failed to load selected delivery note details.");
    }
  };

  const applyDeliveriesToInvoice = async (
    deliveryIds: string[],
    invoiceType: string,
    explicitSalesOrderId?: string,
  ) => {
    const cleanIds = Array.from(new Set(deliveryIds.map((v) => String(v).trim()).filter(Boolean)));
    if (cleanIds.length === 0) {
      const soId = explicitSalesOrderId || formData.salesOrder;
      setFormData((prev) => ({
        ...prev,
        deliveryNote: "",
        deliveryNoteNo: "",
        deliveryNoteIds: [],
        deliveryNoteNos: [],
      }));
      if (soId) {
        await applySalesOrderToInvoice(String(soId));
      }
      return;
    }

    if (cleanIds.length === 1) {
      setFormData((prev) => ({
        ...prev,
        deliveryNote: cleanIds[0],
        deliveryNoteIds: [cleanIds[0]],
      }));
      await applyDeliveryToInvoice(cleanIds[0], invoiceType, explicitSalesOrderId);
      return;
    }

    try {
      setErrorMessage("");
      const deliveries = await Promise.all(cleanIds.map((dnId) => getDelivery(dnId)));
      const resolvedSalesOrderId = String(
        explicitSalesOrderId || formData.salesOrder || deliveries[0]?.salesOrder || "",
      ).trim();

      let salesOrder: SalesOrderFormData | null = null;
      if (resolvedSalesOrderId) {
        try {
          salesOrder = await getSalesOrder(resolvedSalesOrderId);
        } catch (soError) {
          console.warn("Could not load linked sales order:", soError);
        }
      }

      const combinedDetails: SalesInvoiceDetailFormData[] = [];
      const deliveryNos: string[] = [];

      deliveries.forEach((delivery, dnIdx) => {
        const dnLabel = delivery.deliveryNo || `DN-${String(cleanIds[dnIdx]).padStart(5, "0")}`;
        deliveryNos.push(dnLabel);
        const sourceDetails = delivery.details.filter(isMeaningfulInvoiceDeliveryDetail);

        sourceDetails.forEach((detail, lineIdx) => {
          const deliveredQuantity = Number(detail.quantity ?? 0);
          const soDetail = salesOrder?.details?.find(
            (d) =>
              (detail.salesOrderDetail &&
                (String(d.apiId ?? "") === String(detail.salesOrderDetail) ||
                  String(d.id ?? "") === String(detail.salesOrderDetail))) ||
              String(d.product ?? "") === String(detail.product ?? ""),
          );
          const invoicedQuantity = Number(detail.invoicedQuantity ?? 0);
          const availableInvoiceQuantity = remainingQuantity(deliveredQuantity, invoicedQuantity);
          const detailRec = detail as unknown as Record<string, unknown>;
          const unitPrice =
            soDetail?.unitPrice !== undefined && soDetail?.unitPrice !== null
              ? Number(soDetail.unitPrice)
              : Number(detailRec.unitPrice ?? detail.unitCost ?? 0);

          const sourceDiscounts: DiscountDetailFormData[] = Array.isArray(soDetail?.discounts)
            ? soDetail.discounts.map((d, dIdx: number) => ({
                id: Date.now() + dnIdx * 10000 + lineIdx * 100 + dIdx,
                discountName: String(d.discountName ?? ""),
                discountAmount: Number(d.discountAmount ?? 0),
              }))
            : [];
          const discountBaseQuantity = Number(soDetail?.quantity ?? deliveredQuantity);
          const lineDiscounts = prorateLineDiscounts(sourceDiscounts, availableInvoiceQuantity, discountBaseQuantity);
          const totalLineDiscount = lineDiscounts.reduce((sum, d) => sum + Number(d.discountAmount || 0), 0);
          const soVatRate = soDetail?.vatRate !== undefined && soDetail?.vatRate !== null ? Number(soDetail.vatRate) : undefined;
          const soVatInclusive = soDetail?.isVatInclusive !== undefined && soDetail?.isVatInclusive !== null ? Boolean(soDetail.isVatInclusive) : undefined;
          const vatRate = soVatRate !== undefined ? soVatRate : (Number(detailRec.vatRate ?? 0) || 0);
          const isVatInclusive = soVatInclusive !== undefined ? soVatInclusive : Boolean(detailRec.isVatInclusive);

          const vatResult = calculateLineVat(availableInvoiceQuantity, unitPrice, totalLineDiscount, vatRate, isVatInclusive);
          const variantId = String(detail.variantId || detail.variant || soDetail?.variantId || soDetail?.variant || "");
          const variantSku = detail.variantSku || soDetail?.variantSku || "";

          combinedDetails.push({
            id: Date.now() + dnIdx * 1000 + lineIdx,
            salesOrderDetail: String(detail.salesOrderDetail || soDetail?.apiId || soDetail?.id || ""),
            deliveryNoteDetail: String(detail.apiId ?? ""),
            deliveryNoteNo: dnLabel,
            product: detail.product,
            productName: detail.productName || soDetail?.productName,
            variant: variantId,
            variantId,
            variantSku,
            quantity: availableInvoiceQuantity,
            sourceQuantity: deliveredQuantity,
            invoicedQuantity,
            availableQuantity: availableInvoiceQuantity,
            discountBaseQuantity,
            sourceDiscounts,
            unitPrice,
            vatRate,
            isVatInclusive,
            vatTotal: vatResult.vatTotal,
            discounts: lineDiscounts,
            lineTotal: vatResult.lineTotal,
          });
        });
      });

      const pids = Array.from(new Set(combinedDetails.map((d) => String(d.product)).filter(Boolean)));
      await loadVariantsForProducts(pids);

      const primaryDelivery = deliveries[0];
      const resolvedSalesChannel =
        primaryDelivery?.salesChannel && primaryDelivery.salesChannel !== "B2C"
          ? primaryDelivery.salesChannel
          : salesOrder?.salesChannel || primaryDelivery?.salesChannel || "B2C";

      setFormData((previous) => {
        const globalDiscounts: DiscountDetailFormData[] =
          Array.isArray(salesOrder?.discounts) && salesOrder.discounts.length > 0
            ? salesOrder.discounts.map((d, dIdx: number) => ({
                id: Date.now() + dIdx,
                discountName: String(d.discountName ?? ""),
                discountAmount: Number(d.discountAmount ?? 0),
              }))
            : previous.discounts || [];

        const details = combinedDetails.length
          ? combinedDetails
          : [createSalesInvoiceDetail(Date.now())];
        const docTotals = calculateDocumentTotals(details, globalDiscounts);

        return {
          ...previous,
          salesOrder: previous.salesOrder || resolvedSalesOrderId,
          salesOrderNo: salesOrder?.orderNo || previous.salesOrderNo,
          deliveryNote: "",
          deliveryNoteNo: deliveryNos.join(", "),
          deliveryNoteIds: cleanIds,
          deliveryNoteNos: deliveryNos,
          salesChannel: resolvedSalesChannel,
          customer: primaryDelivery?.customer || salesOrder?.customer || previous.customer,
          warehouse: primaryDelivery?.warehouse || salesOrder?.warehouse || previous.warehouse,
          discounts: globalDiscounts,
          subTotal: docTotals.subTotal,
          vatTotal: docTotals.vatTotal,
          totalAmount: docTotals.totalAmount,
          details,
        };
      });
    } catch (error) {
      console.error("Failed to load multiple delivery notes:", error);
      setErrorMessage(error instanceof Error ? error.message : "Failed to load selected delivery notes.");
    }
  };

  const toggleMultiDeliveryNote = (deliveryId: string) => {
    if (isViewMode || saving || isCreditMemo) return;
    const idStr = String(deliveryId);
    const exists = selectedDeliveryNoteIds.includes(idStr);
    const nextIds = exists
      ? selectedDeliveryNoteIds.filter((v) => v !== idStr)
      : [...selectedDeliveryNoteIds, idStr];
    setFormData((prev) => ({
      ...prev,
      deliveryNote: nextIds.length === 1 ? nextIds[0] : "",
      deliveryNoteIds: nextIds,
    }));
    void applyDeliveriesToInvoice(nextIds, String(formData.invoiceType), String(formData.salesOrder || ""));
  };

  const updateForm = <K extends keyof SalesInvoiceFormData>(key: K, value: SalesInvoiceFormData[K]) => {
    if (key === "invoiceType") {
      const nextInvoiceType = String(value ?? "INVOICE");
      setErrorMessage("");
      setSuccessMessage("");
      setFormData((previous) => ({
        ...previous,
        invoiceType: String(value ?? "INVOICE"),
        status: isCreditMemoType(nextInvoiceType) ? "DRAFT" : previous.status,
        salesOrder: "",
        deliveryNote: "",
        customer: "",
        warehouse: "",
        subTotal: 0,
        vatTotal: 0,
        totalAmount: 0,
        discounts: [],
        details: [createSalesInvoiceDetail(Date.now())],
      }));
      return;
    }

    if (key === "salesOrder") {
      const selectedSalesOrderId = String(value ?? "").trim();
      setErrorMessage("");
      if (!selectedSalesOrderId) {
        setFormData((previous) => ({
          ...previous,
          salesOrder: "",
          salesOrderNo: "",
          deliveryNote: "",
          customer: "",
          warehouse: "",
          subTotal: 0,
          vatTotal: 0,
          totalAmount: 0,
          discounts: [],
          details: [createSalesInvoiceDetail(Date.now())],
        }));
        return;
      }

      const matchingDeliveries = selectOptions.deliveryNotes.filter(
        (opt) => String(opt.salesOrderId || "") === selectedSalesOrderId,
      );
      const autoDeliveryId =
        matchingDeliveries.length === 1 ? String(matchingDeliveries[0].value) : "";

      setFormData((previous) => ({
        ...previous,
        salesOrder: selectedSalesOrderId,
        deliveryNote: autoDeliveryId,
        deliveryNoteIds: autoDeliveryId ? [autoDeliveryId] : [],
        deliveryNoteNos: [],
      }));
      if (autoDeliveryId) {
        void applyDeliveryToInvoice(
          autoDeliveryId,
          String(formData.invoiceType),
          selectedSalesOrderId,
        );
      } else {
        void applySalesOrderToInvoice(selectedSalesOrderId);
      }
      return;
    }

    setFormData((previous) => {
      const updated = { ...previous, [key]: value };
      if (key === "discounts") {
        const discounts = Array.isArray(value) ? (value as DiscountDetailFormData[]) : [];
        const docTotals = calculateDocumentTotals(updated.details, discounts);
        updated.subTotal = docTotals.subTotal;
        updated.vatTotal = docTotals.vatTotal;
        updated.totalAmount = docTotals.totalAmount;
      }
      return updated;
    });

    if (key === "deliveryNote") {
      const selectedDeliveryId = String(value ?? "");
      if (!selectedDeliveryId) {
        if (!isCreditMemo && formData.salesOrder) {
          void applySalesOrderToInvoice(String(formData.salesOrder));
          return;
        }
        setFormData((previous) => ({
          ...previous,
          customer: "",
          warehouse: "",
          subTotal: 0,
          vatTotal: 0,
          totalAmount: 0,
          details: [createSalesInvoiceDetail(Date.now())],
        }));
        return;
      }

      void applyDeliveryToInvoice(selectedDeliveryId, String(formData.invoiceType));
      return;
    }

    if (
      (key === "customer" || key === "invoiceDate") &&
      !isCreditMemo &&
      !formData.salesOrder &&
      !formData.deliveryNote
    ) {
      const resolvedCust = key === "customer" ? String(value ?? "") : formData.customer;
      const resolvedDate = key === "invoiceDate" ? String(value ?? "") : formData.invoiceDate;
      void repriceLinesForCustomer(resolvedCust, resolvedDate);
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
      if (String(prev.invoiceType || "").toUpperCase() === "CREDIT_MEMO" || prev.salesOrder || prev.deliveryNote) {
        return prev;
      }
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
      const totals = calculateDocumentTotals(details, prev.discounts);
      return {
        ...prev,
        details,
        subTotal: totals.subTotal,
        vatTotal: totals.vatTotal,
        totalAmount: totals.totalAmount,
      };
    });
  };

  const updateDetail = <K extends keyof SalesInvoiceDetailFormData>(
    detailId: number,
    key: K,
    value: SalesInvoiceDetailFormData[K],
  ) => {
    if (isCreditMemo && ["product", "quantity", "unitPrice", "vatRate", "isVatInclusive", "discounts", "lineTotal"].includes(String(key))) {
      return;
    }

    if (key === "product") {
      const prodId = String(value ?? "");
      if (prodId) {
        const activePriceList = selectedCustomerPriceList;
        const activeDate = formData.invoiceDate;
        void loadVariantsForProducts([prodId]);
        void getProductById(prodId)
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
              const totals = calculateDocumentTotals(details, prev.discounts);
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
        if (key === "quantity" && detail.sourceDiscounts && Number(detail.discountBaseQuantity ?? 0) > 0) {
          updated = {
            ...updated,
            discounts: prorateLineDiscounts(
              detail.sourceDiscounts,
              Number(value ?? 0),
              Number(detail.discountBaseQuantity ?? 0),
            ),
          };
        }
        if (key === "product") {
          return {
            ...updated,
            variant: "",
            variantId: "",
            variantSku: "",
            deliveryNoteDetail: "",
            salesOrderDetail: "",
          };
        }
        if (key === "variantId") {
          return { ...updated, variant: String(value ?? ""), variantId: String(value ?? "") };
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
    if (isCreditMemo) return;
    setFormData((previous) => ({
      ...previous,
      details: [...previous.details, createSalesInvoiceDetail(Date.now())],
    }));
  };

  const removeDetail = (detailId: number) => {
    if (isCreditMemo) return;
    setFormData((previous) => {
      const details = previous.details.filter((detail) => detail.id !== detailId);
      const safeDetails = details.length > 0 ? details : [createSalesInvoiceDetail(1)];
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

      if (!String(formData.invoiceDate ?? "").trim()) {
        setErrorMessage("Invoice Date is required.");
        return;
      }

      const creditMemoValidationError = validateCreditMemo(
        formData,
        selectOptions.inboundReturnDeliveries,
        isEditMode,
      );
      if (creditMemoValidationError) {
        setErrorMessage(creditMemoValidationError);
        return;
      }

      if (!isCreditMemo && !formData.salesOrder) {
        setErrorMessage("Please select a Sales Order.");
        return;
      }

      if (isDeliveryNoteRequiredForOrder && selectedDeliveryNoteIds.length === 0) {
        setErrorMessage("Please select the Delivery Note for the selected Sales Order.");
        return;
      }

      if (!isCreditMemo) {
        const positiveLines = formData.details.filter((detail) => Number(detail.quantity ?? 0) > 0);
        if (!positiveLines.length) {
          setErrorMessage("No invoiceable quantity remains on the selected source document.");
          return;
        }
        for (const [index, detail] of formData.details.entries()) {
          const quantity = Number(detail.quantity ?? 0);
          const available = Number(detail.availableQuantity ?? 0);
          if (detail.salesOrderDetail && quantity > available + 1e-9) {
            setErrorMessage(
              `Line #${index + 1} invoice quantity (${quantity}) cannot exceed available quantity (${available}).`,
            );
            return;
          }
        }
      }

      const payload = buildSalesInvoicePayload(formData);
      if (isEditMode && id) {
        await updateSalesInvoice(id, payload);
      } else {
        await createSalesInvoice(payload);
      }

      router.push("/sales/salesinvoice");
      router.refresh();
    } catch (error) {
      console.error("Failed to save sales invoice:", error);
      setErrorMessage(error instanceof Error ? error.message : "Failed to save sales invoice.");
    } finally {
      setSaving(false);
    }
  };

  const handlePostInvoice = async () => {
    if (!id || isPostedInvoiceStatus(String(formData.status))) return;

    try {
      setSaving(true);
      setErrorMessage("");
      setSuccessMessage("");
      await postSalesInvoice(id);
      const refreshedInvoice = await getSalesInvoice(id);
      let context: CreditMemoContext = { invoice: refreshedInvoice };

      if (isCreditMemo) {
        try {
          context = await hydrateCreditMemoInvoice(refreshedInvoice);
        } catch (sourceError) {
          console.error("Failed to reload Inbound Return Delivery context:", sourceError);
        }

        if (context.inboundReturnDeliveryOption) {
          setSelectOptions((previous) => ({
            ...previous,
            inboundReturnDeliveries: mergeSalesInvoiceOptions(
              previous.inboundReturnDeliveries,
              [context.inboundReturnDeliveryOption as SalesInvoiceSelectOption],
            ),
          }));
        }
      }

      setFormData(context.invoice);
      setSuccessMessage(
        isCreditMemo ? "Credit Memo posted successfully." : "Sales invoice posted successfully.",
      );
      router.refresh();
    } catch (error) {
      console.error("Failed to post invoice:", error);
      setErrorMessage(error instanceof Error ? error.message : "Failed to post invoice.");
    } finally {
      setSaving(false);
    }
  };

  const canCreateCreditMemo = Boolean(
    id &&
      !isCreditMemo &&
      ["POSTED", "PAID"].includes(String(formData.status || "").toUpperCase()),
  );

  const handleCreateCreditMemo = async () => {
    if (!id || !canCreateCreditMemo) return;
    const confirmed = window.confirm(
      `Create a draft Credit Memo from invoice ${formData.invoiceNo || id}? You can review it before posting.`,
    );
    if (!confirmed) return;

    try {
      setSaving(true);
      setErrorMessage("");
      setSuccessMessage("");
      const created = await createSalesInvoiceCreditMemo(id);
      if (created?.id) {
        router.push(`/sales/salesinvoice/${created.id}`);
        router.refresh();
      }
    } catch (error) {
      console.error("Failed to create credit memo:", error);
      setErrorMessage(error instanceof Error ? error.message : "Failed to create credit memo.");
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
            Loading sales invoice...
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="min-h-screen bg-slate-50 px-6 pb-28 font-sans lg:px-10">
      <div className="sticky top-0 z-10 mx-auto flex items-center justify-between bg-slate-50 py-8">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-accent-blue p-3 text-white">
            <Package size={22} />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">{pageTitle}</h1>
            <p className="text-xs font-medium text-slate-500">
              {isCreditMemo
                ? "Create and post a Credit Memo from a confirmed Inbound Return Delivery."
                : "Select a Sales Order as primary source, with optional Delivery Note refinement."}
            </p>
          </div>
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

          {id && (
            <>
              <button
                type="button"
                onClick={() => window.open(`/print/sales/invoice/${id}`, '_blank')}
                className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-bold uppercase text-slate-700 shadow-sm transition-all hover:bg-slate-50 hover:cursor-pointer"
                title="Print Standard Sales Invoice"
              >
                <Printer size={15} />
                Print Invoice
              </button>

              <button
                type="button"
                onClick={() => window.open(`/print/sales/mushak-6-3/${id}`, '_blank')}
                className="flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-2 text-xs font-bold uppercase text-emerald-800 shadow-sm transition-all hover:bg-emerald-100 hover:cursor-pointer"
                title="Print Mushak 6.3 (কর চালানপত্র)"
              >
                <FileText size={15} />
                মূসক ৬.৩ (Mushak 6.3)
              </button>
            </>
          )}

          {canPostInvoice && (
            <button
              type="button"
              onClick={handlePostInvoice}
              disabled={saving}
              className="flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2 text-xs font-bold uppercase text-white shadow-sm transition-all hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-70 hover:cursor-pointer"
            >
              <CheckCircle2 size={16} />
              {saving ? "Posting..." : isCreditMemo ? "Post Credit Memo" : "Post Invoice"}
            </button>
          )}

          {canCreateCreditMemo && (
            <button
              type="button"
              onClick={handleCreateCreditMemo}
              disabled={saving}
              className="flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-5 py-2 text-xs font-bold uppercase text-amber-800 shadow-sm transition-all hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-70 hover:cursor-pointer"
            >
              <RotateCcw size={15} />
              Create Credit Memo
            </button>
          )}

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

      {successMessage && (
        <div className="mb-6 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
          {successMessage}
        </div>
      )}


      <div className="mx-auto max-w-7xl space-y-6">
        <SalesFormSection
          title={isCreditMemo ? "Credit Memo Header" : "Sales Invoice Header"}
          description={
            isCreditMemo
              ? "Select a confirmed Inbound Return Delivery. Customer, warehouse, status, and amount come from the return workflow."
              : "Main document information and customer/warehouse references."
          }
          fields={headerFields}
          formData={formData}
          disabled={isViewMode || saving}
          onChange={updateForm}
        />

        {!isCreditMemo && formData.salesOrder && matchingOutboundDeliveries.length > 1 && (
          <div className="rounded-2xl border border-blue-100 bg-blue-50/40 p-6 shadow-sm">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                  Select Delivery Notes ({selectedDeliveryNoteIds.length} / {matchingOutboundDeliveries.length} selected)
                </h3>
                <p className="text-xs text-slate-500">
                  Select one or multiple deliveries to combine into a single invoice, or leave all unchecked to invoice directly from the Sales Order (before delivery).
                </p>
              </div>
              {!isViewMode && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => {
                      const allIds = matchingOutboundDeliveries.map((d) => String(d.value));
                      setFormData((prev) => ({ ...prev, deliveryNote: "", deliveryNoteIds: allIds }));
                      void applyDeliveriesToInvoice(allIds, String(formData.invoiceType), String(formData.salesOrder));
                    }}
                    className="rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-xs font-bold uppercase text-blue-700 hover:bg-blue-50 hover:cursor-pointer"
                  >
                    Select All ({matchingOutboundDeliveries.length})
                  </button>
                  <button
                    type="button"
                    disabled={saving || selectedDeliveryNoteIds.length === 0}
                    onClick={() => {
                      void applyDeliveriesToInvoice([], String(formData.invoiceType), String(formData.salesOrder));
                    }}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold uppercase text-slate-600 hover:bg-slate-50 disabled:opacity-50 hover:cursor-pointer"
                  >
                    Invoice From Order Only
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {matchingOutboundDeliveries.map((dn) => {
                const dnId = String(dn.value);
                const checked = selectedDeliveryNoteIds.includes(dnId);
                return (
                  <label
                    key={dnId}
                    className={`flex items-start gap-3 rounded-xl border p-3 transition-all ${
                      checked
                        ? "border-blue-400 bg-white shadow-xs"
                        : "border-slate-200 bg-white/70 hover:border-blue-200"
                    } ${isViewMode ? "cursor-default" : "cursor-pointer"}`}
                  >
                    <input
                      type="checkbox"
                      disabled={isViewMode || saving}
                      checked={checked}
                      onChange={() => toggleMultiDeliveryNote(dnId)}
                      className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-accent-blue"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-slate-900">{dn.label}</p>
                      {dn.meta && <p className="truncate text-[11px] text-slate-500">{dn.meta}</p>}
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        {!isCreditMemo && formData.salesOrder && matchingOutboundDeliveries.length === 0 && (
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs font-medium text-amber-800">
            <strong>Invoice-First Mode:</strong> No Delivery Notes exist yet for this Sales Order. You can save and post this invoice now (AR, Revenue, and VAT will post immediately), then create and post Delivery Note(s) later to deduct stock and post COGS.
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">

            <SalesDetailSection
              title={isCreditMemo ? "Credit Memo Lines" : "Invoice Lines"}
              description={
                isCreditMemo
                  ? "Returned products loaded from the selected Inbound Return Delivery. Product, quantity, and price remain source-controlled."
                  : "Add invoiceable delivered products and pricing."
              }
              fields={lineFields}
              details={formData.details}
              variantsMap={variantsMap}
              disabled={isViewMode || saving}
              allowLineManagement={!isCreditMemo && !formData.salesOrder}
              onAdd={addDetail}
              onRemove={removeDetail}
              onChange={updateDetail}
            />
          </div>

          <aside className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm h-fit">
            <h2 className="mb-6 text-sm font-bold uppercase text-slate-800">Document Summary</h2>
            <div className="space-y-4 text-sm">
              <DocumentQuantitySummary details={formData.details} quantityField="quantity" variant="sidebar" />
              <SummaryRow label="Price List" value={getPriceListDisplayLabel(selectedCustomerPriceList)} />
              <SummaryRow label="Type" value={String(formData.invoiceType || "—")} />
              <SummaryRow label="Status" value={String(formData.status || "—")} />
              {!isCreditMemo && (
                <SummaryRow
                  label="Sales Order"
                  value={
                    selectOptions.salesOrders.find(
                      (o) => String(o.value) === String(formData.salesOrder),
                    )?.label ||
                    formData.salesOrderNo ||
                    String(formData.salesOrder || "—")
                  }
                />
              )}
              <SummaryRow
                label={isCreditMemo ? "Inbound Return Delivery" : "Delivery Note"}
                value={
                  (isCreditMemo
                    ? selectOptions.inboundReturnDeliveries
                    : selectOptions.deliveryNotes
                  ).find((o) => String(o.value) === String(formData.deliveryNote))?.label ||
                  formData.deliveryNoteNo ||
                  (formData.deliveryNote ? String(formData.deliveryNote) : isCreditMemo ? "—" : "Optional (Not Selected)")
                }
              />
              <SummaryRow label="Lines" value={String(formData.details.length)} />
              <div className="flex flex-col gap-2 py-1">
                <span className="font-semibold text-slate-500">Global Discounts</span>
                <DiscountsManager
                  discounts={formData.discounts || []}
                  disabled={isViewMode || saving}
                  onChange={(discounts) => updateForm("discounts", discounts)}
                />
              </div>
              <div className="border-t border-slate-200 pt-4 mt-2 space-y-2">
                <SummaryRow
                  label={isCreditMemo ? "Credit Sub Total (Excl. VAT)" : "Sub Total (Excl. VAT)"}
                  value={formatCurrency(Number(formData.subTotal ?? 0))}
                />
                <SummaryRow
                  label={isCreditMemo ? "Credit Total VAT" : "Total VAT"}
                  value={formatCurrency(Number(formData.vatTotal ?? 0))}
                />
                <SummaryRow
                  label={isCreditMemo ? "Credit Amount" : "Grand Total"}
                  value={formatCurrency(Number(formData.totalAmount ?? 0))}
                  strong
                />
              </div>
            </div>
          </aside>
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
  disabled,
  onChange,
}: {
  title: string;
  description?: string;
  fields: SalesInvoiceFieldConfig[];
  formData: T;
  disabled: boolean;
  onChange: <K extends keyof T>(key: K, value: T[K]) => void;
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
      <div className="mb-7 flex items-center gap-3 border-b border-slate-100 pb-5">
        <Package size={20} className="text-accent-blue" />
        <div>
          <h2 className="text-sm font-bold uppercase text-slate-800">{title}</h2>
          {description && <p className="text-xs text-slate-500">{description}</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {fields.map((field) => (
          <SalesField
            key={field.key}
            field={field}
            value={formData[field.key as keyof T]}
            disabled={disabled || Boolean(field.readOnly)}
            onChange={(value) => onChange(field.key as keyof T, value as T[keyof T])}
          />
        ))}
      </div>
    </section>
  );
}

function SalesDetailSection({
  title,
  description,
  fields,
  details,
  variantsMap = {},
  disabled,
  allowLineManagement,
  onAdd,
  onRemove,
  onChange,
}: {
  title: string;
  description: string;
  fields: SalesInvoiceFieldConfig[];
  details: SalesInvoiceDetailFormData[];
  variantsMap?: Record<string, SalesInvoiceSelectOption[]>;
  disabled: boolean;
  allowLineManagement: boolean;
  onAdd: () => void;
  onRemove: (detailId: number) => void;
  onChange: <K extends keyof SalesInvoiceDetailFormData>(
    detailId: number,
    key: K,
    value: SalesInvoiceDetailFormData[K],
  ) => void;
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
      <div className="mb-7 flex items-center justify-between border-b border-slate-100 pb-5">
        <div className="flex items-center gap-3">
          <Package size={20} className="text-accent-blue" />
          <div>
            <h2 className="text-sm font-bold uppercase text-slate-800">{title}</h2>
            <p className="text-xs text-slate-500">{description}</p>
          </div>
        </div>
        {!disabled && allowLineManagement && (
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
              <span className="text-xs font-black uppercase tracking-widest text-slate-500">
                Line #{index + 1}
              </span>
              {!disabled && allowLineManagement && details.length > 1 && (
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
                    value={detail[field.key as keyof SalesInvoiceDetailFormData]}
                    disabled={disabled || Boolean(field.readOnly) || field.key === "lineTotal"}
                    onChange={(value) =>
                      onChange(
                        detail.id,
                        field.key as keyof SalesInvoiceDetailFormData,
                        value as SalesInvoiceDetailFormData[keyof SalesInvoiceDetailFormData],
                      )
                    }
                  />

                  {field.key === "product" && (() => {
                    const productVariants = variantsMap[String(detail.product)] || [];
                    const currentVariant = String(detail.variantId || detail.variant || "");
                    const shouldShow = productVariants.length > 0 || Boolean(currentVariant);
                    if (!shouldShow) return null;

                    const options = [...productVariants];
                    if (currentVariant && !options.some((o) => String(o.value) === String(currentVariant))) {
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
                        disabled={disabled || Boolean(field.readOnly)}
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
              <span className="mb-2 block text-[11px] font-bold uppercase tracking-wider text-slate-500">Line Discounts</span>
              <DiscountsManager
                discounts={detail.discounts || []}
                disabled={disabled || Boolean(detail.sourceDiscounts?.length)}
                onChange={(discounts) => onChange(detail.id, "discounts", discounts)}
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function SalesField({
  field,
  value,
  disabled,
  onChange,
}: {
  field: SalesInvoiceFieldConfig;
  value: unknown;
  disabled: boolean;
  onChange: (value: string | number) => void;
}) {
  const inputClasses =
    "w-full rounded-[0.75rem] border border-slate-200 bg-white px-[0.9rem] py-[0.7rem] text-[13px] font-medium text-slate-900 shadow-sm outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/10 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";
  const wrapperClass = field.colSpan === "full" ? "md:col-span-2" : "";

  return (
    <div className={wrapperClass}>
      <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
        {field.label}
        {field.required && <span className="ml-0.5 text-red-500">*</span>}
      </label>

      {field.type === "select" ? (
        <div className="relative">
          {field.searchable ? (
            <SearchableSelect
              disabled={disabled}
              value={String(value ?? "")}
              options={field.options}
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
          <ChevronDown
            className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            size={16}
          />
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
          required={Boolean(field.required)}
          disabled={disabled}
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

function SummaryRow({ label, value, strong }: { label: string; value: string; strong?: boolean; }) {
  if (strong) {
    return (
      <div className="flex items-center justify-between py-1">
        <span className="text-sm font-bold uppercase text-slate-800">{label}</span>
        <span className="text-lg font-black text-slate-900">{String(value || "—").replaceAll("_", " ")}</span>
      </div>
    );
  }
  return (
    <div className="flex items-center justify-between py-1">
      <span className="text-xs font-bold uppercase text-slate-500">{label}</span>
      <span className="max-w-[55%] truncate text-right text-xs font-black text-slate-900">
        {String(value || "—").replaceAll("_", " ")}
      </span>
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
