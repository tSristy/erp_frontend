"use client";
import DocumentQuantitySummary from "@/components/transactions/DocumentQuantitySummary";
import SearchableSelect from "@/components/ui/SearchableSelect";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, ChevronDown, Package, Plus, RotateCcw, Save, Trash2, Undo2, X } from "lucide-react";
import type { DeliveryDetailFormData, DeliveryFieldConfig, DeliveryFormData, DeliverySelectOption } from "@/types/sales/delivery";
import { buildDeliveryPayload, confirmDelivery, createDelivery, createDeliveryDetail, createDeliveryReturn, emptyDeliveryFormData, fetchDeliveryDependencyOptions, fetchNextDeliveryNo, getDelivery, updateDelivery } from "@/services/sales/delivery-service";
import { getSalesOrder } from "@/services/sales/sales-order-service";
import { remainingQuantity } from "@/utils/sales-allocation";
import { getProductById } from "@/services/inventory/product-service";
import { getCurrentStockSerialNo } from "@/services/inventory/inventory-report-service";

type DeliveryNoteFormMode = "create" | "edit" | "view";

type DeliveryNoteFormProps = {
  mode?: DeliveryNoteFormMode;
  id?: string | null;
};

type SelectOptionsState = {
  customers: DeliverySelectOption[];
  warehouses: DeliverySelectOption[];
  locations: DeliverySelectOption[];
  products: DeliverySelectOption[];
  salesOrders: DeliverySelectOption[];
  returnSalesOrders: DeliverySelectOption[];
  salesOrderDetails: DeliverySelectOption[];
  batches: DeliverySelectOption[];
};

const deliveryStatusOptions: DeliverySelectOption[] = [
  { value: "DRAFT", label: "Draft" },
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "SHIPPED", label: "Shipped" },
  { value: "DELIVERED", label: "Delivered" },
  { value: "CANCELLED", label: "Cancelled" },
];

const deliveryTypeOptions: DeliverySelectOption[] = [
  { value: "OUTBOUND", label: "Outbound" },
  { value: "INBOUND_RETURN", label: "Inbound Return" },
];

const salesChannelOptions: DeliverySelectOption[] = [
  { value: "B2B", label: "B2B" },
  { value: "B2C", label: "B2C" },
  { value: "RETAIL", label: "Retail" },
  { value: "ECOMMERCE", label: "E-Commerce" },
];

function formatVariantOptions(variants: unknown[] = []): DeliverySelectOption[] {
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

function isMeaningfulDeliveryOrderDetail(detail: { product?: string; quantity?: number; }) {
  return Boolean(detail.product && Number(detail.quantity ?? 0) > 0);
}

function getProductOption(productId: string | number | undefined, products: DeliverySelectOption[]) {
  return products.find((product) => String(product.value) === String(productId ?? ""));
}

function isLineSerialTracked(detail: DeliveryDetailFormData, products: DeliverySelectOption[]) {
  return Boolean(detail.productSerialTracked || getProductOption(detail.product, products)?.serialTracked);
}

function getProductDisplayName(detail: DeliveryDetailFormData, products: DeliverySelectOption[]) {
  return detail.productName || getProductOption(detail.product, products)?.label || detail.product || "Selected product";
}

function validateDeliverySerialNumbers(formData: DeliveryFormData, products: DeliverySelectOption[]) {
  const isInboundReturn = String(formData.deliveryType).toUpperCase() === "INBOUND_RETURN";

  for (const [index, detail] of formData.details.entries()) {
    if (!detail.product) continue;

    const quantity = Number(detail.quantity ?? 0);
    if (isInboundReturn && quantity <= 0) continue;

    const serialNumbers = getUniqueSerialNumbers(detail.serialNumbers);
    const serialTracked = isLineSerialTracked(detail, products);

    if (!serialTracked) continue;

    const productName = getProductDisplayName(detail, products);
    if (!Number.isInteger(quantity) || quantity <= 0) {
      return `Line #${index + 1} (${productName}) is serial tracked. Quantity must be a positive whole number.`;
    }

    if (serialNumbers.length !== quantity) {
      return `Line #${index + 1} (${productName}) is serial tracked. Quantity is ${quantity}, so exactly ${quantity} unique serial number${quantity === 1 ? "" : "s"} required. Current serial count: ${serialNumbers.length}.`;
    }
  }

  return "";
}


function isConfirmedDeliveryStatus(status: string) {
  return ["CONFIRMED", "DELIVERED", "SHIPPED", "COMPLETED", "POSTED"].includes(
    String(status || "").toUpperCase(),
  );
}

function validateInboundReturnDelivery(formData: DeliveryFormData, isEditMode: boolean) {
  if (String(formData.deliveryType).toUpperCase() !== "INBOUND_RETURN") return "";
  if (!formData.salesOrder && !isEditMode) return "Select a confirmed Return Sales Order.";

  let hasPositiveQuantity = false;

  for (const [index, detail] of formData.details.entries()) {
    if (!detail.product) continue;

    const quantity = Number(detail.quantity ?? 0);
    const sourceQuantity = Number(detail.sourceQuantity ?? 0);

    if (!Number.isFinite(quantity) || quantity < 0) {
      return `Line #${index + 1} received quantity cannot be negative.`;
    }

    if (quantity === 0) continue;
    hasPositiveQuantity = true;

    if (sourceQuantity > 0 && quantity > sourceQuantity) {
      return `Line #${index + 1} received quantity cannot exceed Return Order quantity (${sourceQuantity}).`;
    }
  }

  return hasPositiveQuantity
    ? ""
    : "Enter a positive received quantity for at least one return line.";
}

type InboundReturnDeliveryContext = {
  delivery: DeliveryFormData;
  returnOrderOption?: DeliverySelectOption;
};

async function hydrateInboundReturnDelivery(
  delivery: DeliveryFormData,
): Promise<InboundReturnDeliveryContext> {
  if (!delivery.salesOrder) {
    return { delivery };
  }

  const salesOrder = await getSalesOrder(delivery.salesOrder);
  const isInbound = String(delivery.deliveryType).toUpperCase() === "INBOUND_RETURN";
  const orderDetailsById = new Map(
    salesOrder.details
      .filter((detail) => detail.apiId !== undefined && detail.apiId !== "")
      .map((detail) => [String(detail.apiId), detail]),
  );
  const orderDetailsByProduct = new Map(
    salesOrder.details.map((detail) => [String(detail.product), detail]),
  );

  return {
    delivery: {
      ...delivery,
      customer: delivery.customer || salesOrder.customer,
      warehouse: delivery.warehouse || salesOrder.warehouse,
      details: delivery.details.map((detail) => {
        const sourceDetail =
          orderDetailsById.get(String(detail.salesOrderDetail || "")) ||
          orderDetailsByProduct.get(String(detail.product || ""));

        if (!sourceDetail) return detail;

        const orderQty = Number(sourceDetail.quantity ?? detail.sourceQuantity ?? 0);
        const totalShipped = Number(sourceDetail.shippedQuantity ?? 0);
        const currentQty = Number(detail.quantity ?? 0);
        const prevDelivered = isInbound
          ? 0
          : detail.previouslyDeliveredQuantity && Number(detail.previouslyDeliveredQuantity) > 0
            ? Number(detail.previouslyDeliveredQuantity)
            : Math.max(0, totalShipped - currentQty);
        const remQty = isInbound
          ? orderQty
          : detail.remainingQuantity && Number(detail.remainingQuantity) > 0
            ? Number(detail.remainingQuantity)
            : remainingQuantity(orderQty, prevDelivered);
        const invQty =
          Number(detail.invoicedQuantity ?? 0) > 0
            ? Number(detail.invoicedQuantity)
            : Number(sourceDetail.invoicedQuantity ?? 0);

        return {
          ...detail,
          salesOrderDetail: detail.salesOrderDetail || String(sourceDetail.apiId ?? ""),
          sourceQuantity: orderQty,
          previouslyDeliveredQuantity: prevDelivered,
          remainingQuantity: remQty,
          invoicedQuantity: invQty,
          productName: detail.productName || sourceDetail.productName,
        };
      }),
    },
    returnOrderOption: isInbound
      ? {
          value: String(delivery.salesOrder),
          label: salesOrder.orderNo || String(delivery.salesOrder),
          meta: [salesOrder.customer, salesOrder.status].filter(Boolean).join(" · "),
          orderType: String(salesOrder.orderType),
          status: String(salesOrder.status),
        }
      : undefined,
  };
}

const emptySelectOptions: SelectOptionsState = {
  customers: [],
  warehouses: [],
  locations: [],
  products: [],
  salesOrders: [],
  returnSalesOrders: [],
  salesOrderDetails: [],
  batches: [],
};

function mergeDeliveryOptions(
  primary: DeliverySelectOption[],
  preserved: DeliverySelectOption[],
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

export default function DeliveryNoteForm({ mode = "create", id = null }: DeliveryNoteFormProps) {
  const router = useRouter();
  const [formData, setFormData] = useState<DeliveryFormData>(emptyDeliveryFormData);
  const [selectOptions, setSelectOptions] = useState<SelectOptionsState>(emptySelectOptions);
  const [variantsMap, setVariantsMap] = useState<Record<string, DeliverySelectOption[]>>({});
  const [loading, setLoading] = useState(mode === "edit" || mode === "view");
  const isLockedNonDraft =
    mode === "edit" &&
    !loading &&
    Boolean(formData.status) &&
    String(formData.status).toUpperCase() !== "DRAFT";
  const isViewMode = mode === "view" || isLockedNonDraft;
  const isEditMode = mode === "edit" && !isLockedNonDraft;
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const isInboundReturn = String(formData.deliveryType).toUpperCase() === "INBOUND_RETURN";
  const [inStockSerialMap, setInStockSerialMap] = useState<
    Record<string, { productId: string; productName: string; serialNo: string }>
  >({});
  const [serialLookupLoaded, setSerialLookupLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const whId = Number(formData.warehouse);
    if (!whId || isInboundReturn || isViewMode) {
      setInStockSerialMap({});
      setSerialLookupLoaded(false);
      return;
    }

    getCurrentStockSerialNo({ warehouseId: whId })
      .then((rows) => {
        if (cancelled) return;
        const nextMap: Record<string, { productId: string; productName: string; serialNo: string }> = {};
        if (Array.isArray(rows)) {
          for (const row of rows) {
            const serialNo = String(row?.serialNo ?? "").trim();
            if (!serialNo) continue;
            nextMap[normalizeSerialKey(serialNo)] = {
              productId: String(row?.productId ?? ""),
              productName: String(row?.productName ?? ""),
              serialNo,
            };
          }
        }
        setInStockSerialMap(nextMap);
        setSerialLookupLoaded(true);
      })
      .catch(() => {
        if (!cancelled) {
          setInStockSerialMap({});
          setSerialLookupLoaded(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [formData.warehouse, isInboundReturn, isViewMode]);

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
  const canConfirmDelivery =
    Boolean(id) &&
    (isEditMode || isViewMode) &&
    !isConfirmedDeliveryStatus(String(formData.status)) &&
    String(formData.status || "").toUpperCase() !== "CANCELLED";

  const pageTitle = useMemo(() => {
    if (isViewMode) return isInboundReturn ? "View Inbound Return Delivery" : "View Delivery Note";
    if (isEditMode) return isInboundReturn ? "Edit Inbound Return Delivery" : "Edit Delivery Note";
    return isInboundReturn ? "Create Inbound Return Delivery" : "Create New Delivery Note";
  }, [isEditMode, isInboundReturn, isViewMode]);

  const headerFields = useMemo<DeliveryFieldConfig[]>(() => {
    const salesOrderOptions = isInboundReturn
      ? selectOptions.returnSalesOrders
      : selectOptions.salesOrders;

    return [
      {
        key: "salesOrder",
        label: isInboundReturn ? "Confirmed Return Sales Order" : "Sales Order",
        type: "select", searchable: true,
        options: salesOrderOptions,
        colSpan: "full",
      },
      {
        key: "deliveryNo",
        label: "Delivery No",
        type: "text",
        colSpan: "full",
        placeholder: "Leave empty to auto-generate (e.g. DN-00001)",
      },
      { key: "deliveryDate", label: "Delivery Date", type: "date" },
      { key: "salesChannel", label: "Sales Channel", type: "select", options: salesChannelOptions },
      { key: "status", label: "Status", type: "select", options: deliveryStatusOptions, readOnly: isInboundReturn },
      { key: "customer", label: "Customer", type: "select", searchable: true, options: selectOptions.customers, readOnly: isInboundReturn },
      { key: "warehouse", label: "Warehouse", type: "select", searchable: true, options: selectOptions.warehouses, readOnly: isInboundReturn },
      { key: "deliveryType", label: "Delivery Type", type: "select", options: deliveryTypeOptions },
      { key: "remarks", label: "Remarks", type: "textarea", colSpan: "full" },
    ];
  }, [
    isInboundReturn,
    selectOptions.customers,
    selectOptions.returnSalesOrders,
    selectOptions.salesOrders,
    selectOptions.warehouses,
  ]);

  const selectedWarehouseOption = useMemo(
    () => selectOptions.warehouses.find((w) => String(w.value) === String(formData.warehouse)),
    [selectOptions.warehouses, formData.warehouse],
  );
  const isBinManagedWarehouse = Boolean(selectedWarehouseOption?.binManaged);
  const warehouseLocationOptions = useMemo(() => {
    if (!formData.warehouse) return selectOptions.locations;
    return selectOptions.locations.filter(
      (loc) => !loc.warehouseId || String(loc.warehouseId) === String(formData.warehouse),
    );
  }, [selectOptions.locations, formData.warehouse]);

  const detailFields = useMemo<DeliveryFieldConfig[]>(() => {
    const locationField: DeliveryFieldConfig[] = isBinManagedWarehouse
      ? [{ key: "location", label: "Bin / Location *", type: "select", searchable: true, options: warehouseLocationOptions, required: true }]
      : [];
    if (isInboundReturn) {
      return [
        { key: "product", label: "Product", type: "select", searchable: true, options: selectOptions.products, readOnly: true },
        { key: "sourceQuantity", label: "Return Order Quantity", type: "number", readOnly: true },
        { key: "quantity", label: "Received Quantity", type: "number" },
        { key: "unitCost", label: "Unit Cost", type: "number", readOnly: true },
        ...locationField,
        { key: "batch", label: "Batch", type: "select", searchable: true, options: selectOptions.batches },
      ];
    }

    return [
      { key: "product", label: "Product", type: "select", searchable: true, options: selectOptions.products },
      { key: "sourceQuantity", label: "Order Qty", type: "number", readOnly: true },
      { key: "previouslyDeliveredQuantity", label: "Previously Delivered", type: "number", readOnly: true },
      { key: "remainingQuantity", label: "Remaining Delivery Qty", type: "number", readOnly: true },
      { key: "quantity", label: "Delivery Qty", type: "number" },
      { key: "invoicedQuantity", label: "Invoiced Quantity", type: "number", readOnly: true },
      { key: "unitCost", label: "Unit Cost", type: "number", readOnly: true },
      ...locationField,
      { key: "batch", label: "Batch", type: "select", searchable: true, options: selectOptions.batches },
    ];
  }, [isInboundReturn, isBinManagedWarehouse, selectOptions.batches, selectOptions.products, warehouseLocationOptions]);

  useEffect(() => {
    let cancelled = false;

    async function loadDependencies() {
      try {
        const options = await fetchDeliveryDependencyOptions();
        if (!cancelled) {
          setSelectOptions((previous) => ({
            ...options,
            returnSalesOrders: mergeDeliveryOptions(
              options.returnSalesOrders,
              previous.returnSalesOrders,
            ),
            salesOrderDetails: mergeDeliveryOptions(
              options.salesOrderDetails,
              previous.salesOrderDetails,
            ),
          }));
        }
      } catch (error) {
        console.error("Failed to load delivery dropdowns:", error);
        if (!cancelled) {
          setErrorMessage(error instanceof Error ? error.message : "Failed to load delivery dropdowns.");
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

    async function loadDelivery() {
      if ((mode !== "edit" && mode !== "view") || !id) {
        let nextNo = "";
        try {
          nextNo = await fetchNextDeliveryNo();
        } catch (e) {
          console.error("Failed to fetch next delivery number:", e);
        }
        if (!cancelled) {
          setFormData({
            ...emptyDeliveryFormData,
            deliveryNo: nextNo,
            deliveryDate: new Date().toISOString().split("T")[0],
            details: [createDeliveryDetail(1)],
          });
          setLoading(false);
        }
        return;
      }

      try {
        setLoading(true);
        setErrorMessage("");
        const delivery = await getDelivery(id);
        let context: InboundReturnDeliveryContext = { delivery };

        try {
          context = await hydrateInboundReturnDelivery(delivery);
        } catch (sourceError) {
          console.error("Failed to load Return Sales Order context:", sourceError);
        }

        if (!cancelled) {
          if (!context.delivery.deliveryNo || /^\d+$/.test(context.delivery.deliveryNo.trim())) {
            context.delivery.deliveryNo = `DN-${String(id).padStart(5, "0")}`;
          }

          if (context.returnOrderOption) {
            setSelectOptions((previous) => {
              if (
                previous.returnSalesOrders.some(
                  (option) => option.value === context.returnOrderOption?.value,
                )
              ) {
                return previous;
              }

              return {
                ...previous,
                returnSalesOrders: [
                  ...previous.returnSalesOrders,
                  context.returnOrderOption as DeliverySelectOption,
                ],
              };
            });
          }

          setFormData(context.delivery);
          if (context.delivery.details && context.delivery.details.length > 0) {
            const pids = Array.from(
              new Set(context.delivery.details.map((d) => String(d.product)).filter(Boolean)),
            );
            void loadVariantsForProducts(pids);
          }
        }
      } catch (error) {
        console.error("Failed to load delivery:", error);
        if (!cancelled) {
          setErrorMessage(error instanceof Error ? error.message : "Failed to load delivery.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadDelivery();

    return () => {
      cancelled = true;
    };
  }, [id, mode]);

  const applySalesOrderToDelivery = async (
    salesOrderId: string,
    deliveryType: DeliveryFormData["deliveryType"],
  ) => {
    const selectedSalesOrderId = salesOrderId.trim();
    if (!selectedSalesOrderId) return;

    try {
      setErrorMessage("");
      setSuccessMessage("");
      const salesOrder = await getSalesOrder(selectedSalesOrderId);
      const isSelectedInboundReturn =
        String(deliveryType).toUpperCase() === "INBOUND_RETURN";

      if (isSelectedInboundReturn) {
        if (String(salesOrder.orderType).toUpperCase() !== "RETURN") {
          setErrorMessage("Select a Return Sales Order for an Inbound Return Delivery.");
          return;
        }

        if (String(salesOrder.status).toUpperCase() !== "CONFIRMED") {
          setErrorMessage("The selected Return Sales Order must be confirmed before delivery.");
          return;
        }
      }

      const sourceDetails = salesOrder.details.filter(isMeaningfulDeliveryOrderDetail);
      const orderDetails = sourceDetails.map((detail, index) => {
        const orderedQuantity = Number(detail.quantity ?? 0);
        const shippedQuantity = Number(detail.shippedQuantity ?? 0);
        const invoicedQuantity = Number(detail.invoicedQuantity ?? 0);
        const availableQuantity = remainingQuantity(orderedQuantity, shippedQuantity);
        const deliveryQuantity = isSelectedInboundReturn
          ? orderedQuantity
          : availableQuantity;
        const unitCost = 0;
        const productOption = getProductOption(detail.product, selectOptions.products);

        return {
          id: Date.now() + index,
          salesOrderDetail: String(detail.apiId ?? ""),
          product: detail.product,
          productName: detail.productName || productOption?.label,
          variant: String(detail.variantId || detail.variant || ""),
          variantId: String(detail.variantId || detail.variant || ""),
          variantSku: detail.variantSku || "",
          productSerialTracked: Boolean(detail.productSerialTracked || productOption?.serialTracked),
          sourceQuantity: orderedQuantity,
          previouslyDeliveredQuantity: isSelectedInboundReturn ? 0 : shippedQuantity,
          remainingQuantity: isSelectedInboundReturn ? orderedQuantity : availableQuantity,
          quantity: deliveryQuantity,
          invoicedQuantity,
          unitCost,
          batch: "",
          location: "",
          serialNumbers: [],
        };
      });

      if (!orderDetails.length) {
        setErrorMessage(
          "Selected sales order has no line details from backend. Please check GET /api/sales-orders/{id} returns details.",
        );
      }

      const pids = Array.from(new Set(orderDetails.map((d) => String(d.product)).filter(Boolean)));
      void loadVariantsForProducts(pids);

      const orderDetailOptions = sourceDetails
        .map((detail, index) => ({
          value: String(detail.apiId ?? ""),
          label: `${salesOrder.orderNo || "Sales Order"} / ${detail.productName || `Line ${index + 1}`}`,
          meta: isSelectedInboundReturn
            ? `Return Qty: ${Number(detail.quantity ?? 0)}`
            : `Order ${Number(detail.quantity ?? 0)} · Delivered ${Number(detail.shippedQuantity ?? 0)} · Remaining ${remainingQuantity(Number(detail.quantity ?? 0), Number(detail.shippedQuantity ?? 0))}`,
          orderType: String(salesOrder.orderType),
          status: String(salesOrder.status),
        }))
        .filter((option) => option.value);

      if (orderDetailOptions.length) {
        setSelectOptions((previous) => {
          const existingValues = new Set(previous.salesOrderDetails.map((option) => option.value));
          const nextOptions = orderDetailOptions.filter((option) => !existingValues.has(option.value));
          return nextOptions.length
            ? { ...previous, salesOrderDetails: [...previous.salesOrderDetails, ...nextOptions] }
            : previous;
        });
      }

      setFormData((previous) => {
        if (String(previous.salesOrder || "") !== selectedSalesOrderId) return previous;

        return {
          ...previous,
          salesChannel: (salesOrder.salesChannel as any) || previous.salesChannel || "B2C",
          status: isSelectedInboundReturn ? "DRAFT" : previous.status,
          customer: salesOrder.customer || previous.customer,
          warehouse: salesOrder.warehouse || previous.warehouse,
          details: orderDetails.length ? orderDetails : [createDeliveryDetail(Date.now())],
        };
      });
    } catch (error) {
      console.error("Failed to load sales order details:", error);
      setErrorMessage(error instanceof Error ? error.message : "Failed to load selected sales order details.");
    }
  };

  const updateForm = <K extends keyof DeliveryFormData>(key: K, value: DeliveryFormData[K]) => {
    setSuccessMessage("");

    if (key === "deliveryType") {
      setErrorMessage("");
      setFormData((previous) => ({
        ...previous,
        deliveryType: value as DeliveryFormData["deliveryType"],
        status: "DRAFT",
        salesOrder: "",
        customer: "",
        warehouse: "",
        details: [createDeliveryDetail(Date.now())],
      }));
      return;
    }

    if (key === "warehouse") {
      setFormData((previous) => ({
        ...previous,
        warehouse: String(value ?? ""),
        details: previous.details.map((d) => ({ ...d, location: "" })),
      }));
      return;
    }

    setFormData((previous) => ({ ...previous, [key]: value }));

    if (key === "salesOrder") {
      const selectedValue = String(value ?? "");
      if (!selectedValue) {
        setFormData((previous) => ({
          ...previous,
          customer: "",
          warehouse: "",
          details: [createDeliveryDetail(Date.now())],
        }));
        return;
      }

      void applySalesOrderToDelivery(selectedValue, formData.deliveryType);
    }
  };

  const updateDetail = <K extends keyof DeliveryDetailFormData>(
    detailId: number,
    key: K,
    value: DeliveryDetailFormData[K],
  ) => {
    setFormData((previous) => ({
      ...previous,
      details: previous.details.map((detail) => {
        if (detail.id !== detailId) return detail;

        if (key === "product") {
          const productOption = getProductOption(String(value ?? ""), selectOptions.products);
          loadVariantsForProduct(String(value ?? ""));
          return {
            ...detail,
            [key]: value,
            variant: "",
            variantId: "",
            variantSku: "",
            productName: productOption?.label || detail.productName,
            productSerialTracked: Boolean(productOption?.serialTracked),
            serialNumbers: getUniqueSerialNumbers(detail.serialNumbers),
          };
        }

        if (key === "variantId" || key === "variant") {
          const varId = String(value ?? "");
          const pVariants = variantsMap[String(detail.product)] || [];
          const matchedVar = pVariants.find((v) => v.value === varId);
          return {
            ...detail,
            variant: varId,
            variantId: varId,
            variantSku: matchedVar?.label || detail.variantSku || "",
          };
        }

        if (key === "serialNumbers") {
          return { ...detail, [key]: getUniqueSerialNumbers(value as string[]) };
        }

        return { ...detail, [key]: value };
      }),
    }));
  };

  const addDetail = () => {
    if (isInboundReturn) return;
    setFormData((previous) => ({
      ...previous,
      details: [...previous.details, createDeliveryDetail(Date.now())],
    }));
  };

  const removeDetail = (detailId: number) => {
    if (isInboundReturn) return;
    setFormData((previous) => {
      const details = previous.details.filter((detail) => detail.id !== detailId);
      return {
        ...previous,
        details: details.length > 0 ? details : [createDeliveryDetail(1)],
      };
    });
  };

  const validateOutboundDeliveryQuantities = (data: DeliveryFormData) => {
    if (String(data.deliveryType).toUpperCase() === "INBOUND_RETURN") return "";

    let hasPositiveQuantity = false;
    for (const [index, detail] of data.details.entries()) {
      if (!detail.product) continue;
      const quantity = Number(detail.quantity ?? 0);
      const remaining = Number(detail.remainingQuantity ?? detail.sourceQuantity ?? 0);
      if (!Number.isFinite(quantity) || quantity < 0) {
        return `Line #${index + 1} delivery quantity cannot be negative.`;
      }
      if (quantity <= 0) continue;
      hasPositiveQuantity = true;
      if (detail.salesOrderDetail && quantity > remaining + 1e-9) {
        return `Line #${index + 1} delivery quantity (${quantity}) cannot exceed remaining order quantity (${remaining}).`;
      }
    }

    return hasPositiveQuantity ? "" : "Enter a positive delivery quantity for at least one order line.";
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

      const normalizedFormData: DeliveryFormData = {
        ...formData,
        details: formData.details.map((detail) => ({
          ...detail,
          location: isBinManagedWarehouse ? detail.location : "",
          productSerialTracked: isLineSerialTracked(detail, selectOptions.products),
          serialNumbers: getUniqueSerialNumbers(detail.serialNumbers),
        })),
      };

      const outboundValidationError = validateOutboundDeliveryQuantities(normalizedFormData);
      if (outboundValidationError) {
        setErrorMessage(outboundValidationError);
        return;
      }

      const inboundReturnValidationError = validateInboundReturnDelivery(normalizedFormData, isEditMode);
      if (inboundReturnValidationError) {
        setErrorMessage(inboundReturnValidationError);
        return;
      }

      const serialValidationError = validateDeliverySerialNumbers(normalizedFormData, selectOptions.products);
      if (serialValidationError) {
        setErrorMessage(serialValidationError);
        return;
      }

      if (!isInboundReturn && serialLookupLoaded) {
        const seenDocSerials = new Set<string>();
        for (const [index, detail] of normalizedFormData.details.entries()) {
          if (!detail.product || Number(detail.quantity ?? 0) <= 0) continue;
          const productName = getProductDisplayName(detail, selectOptions.products);
          for (const serial of detail.serialNumbers) {
            const key = normalizeSerialKey(serial);
            if (seenDocSerials.has(key)) {
              setErrorMessage(`Line #${index + 1}: Duplicate serial number "${serial}" appears on multiple lines.`);
              return;
            }
            seenDocSerials.add(key);
            const matched = inStockSerialMap[key];
            if (!matched) {
              setErrorMessage(
                `Line #${index + 1} (${productName}): Serial number "${serial}" is not in stock in the selected warehouse.`,
              );
              return;
            }
            if (matched.productId && String(matched.productId) !== String(detail.product)) {
              setErrorMessage(
                `Line #${index + 1}: Serial number "${serial}" belongs to "${matched.productName || `Product #${matched.productId}`}", not "${productName}".`,
              );
              return;
            }
          }
        }
      }

      if (isBinManagedWarehouse) {
        for (const [index, detail] of normalizedFormData.details.entries()) {
          if (!detail.product || Number(detail.quantity ?? 0) <= 0) continue;
          if (!String(detail.location || "").trim()) {
            setErrorMessage(
              `Line #${index + 1}: Bin / Location is required because the selected warehouse is bin-managed.`,
            );
            return;
          }
        }
      }

      const payload = buildDeliveryPayload(normalizedFormData);
      if (isEditMode && id) {
        await updateDelivery(id, payload);
      } else {
        await createDelivery(payload);
      }

      router.push("/sales/deliverynote");
      router.refresh();
    } catch (error) {
      console.error("Failed to save delivery:", error);
      setErrorMessage(error instanceof Error ? error.message : "Failed to save delivery.");
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelivery = async () => {
    if (!id || !canConfirmDelivery) return;

    const confirmed = window.confirm(
      `Post ${isInboundReturn ? "inbound return delivery" : "delivery note"} ${formData.deliveryNo || id}? This will update stock balances and post accounting entries.`,
    );
    if (!confirmed) return;

    try {
      setSaving(true);
      setErrorMessage("");
      setSuccessMessage("");
      await confirmDelivery(id);
      const refreshedDelivery = await getDelivery(id);
      let context: InboundReturnDeliveryContext = { delivery: refreshedDelivery };

      try {
        context = await hydrateInboundReturnDelivery(refreshedDelivery);
      } catch (sourceError) {
        console.error("Failed to reload Sales Order context:", sourceError);
      }

      if (!context.delivery.deliveryNo || /^\d+$/.test(context.delivery.deliveryNo.trim())) {
        context.delivery.deliveryNo = `DN-${String(id).padStart(5, "0")}`;
      }

      setFormData(context.delivery);
      setSuccessMessage(
        isInboundReturn
          ? "Inbound Return Delivery posted successfully."
          : "Delivery Note posted successfully.",
      );
      router.refresh();
    } catch (error) {
      console.error("Failed to confirm delivery:", error);
      setErrorMessage(error instanceof Error ? error.message : "Failed to post delivery.");
    } finally {
      setSaving(false);
    }
  };

  const canCreateReturn = Boolean(
    id &&
      !isInboundReturn &&
      String(formData.status || "").toUpperCase() === "SHIPPED",
  );

  const handleCreateReturn = async () => {
    if (!id || !canCreateReturn) return;
    const confirmed = window.confirm(
      `Create a draft Inbound Return Delivery from ${formData.deliveryNo || id}? You can review or adjust quantities before posting.`,
    );
    if (!confirmed) return;

    try {
      setSaving(true);
      setErrorMessage("");
      setSuccessMessage("");
      const created = await createDeliveryReturn(id);
      if (created?.id) {
        router.push(`/sales/deliverynote/${created.id}`);
        router.refresh();
      }
    } catch (error) {
      console.error("Failed to create delivery return:", error);
      setErrorMessage(error instanceof Error ? error.message : "Failed to create delivery return.");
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
            Loading delivery note...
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
          <p className="text-xs font-medium text-slate-500">
            {isInboundReturn
              ? "Receive returned items against a confirmed Return Sales Order."
              : "Prepare delivery document from sales order lines."}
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

          {canConfirmDelivery && (
            <button
              type="button"
              onClick={handleConfirmDelivery}
              disabled={saving}
              className="flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2 text-xs font-bold uppercase text-white shadow-sm transition-all hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-70 hover:cursor-pointer"
            >
              <CheckCircle2 size={16} />
              {saving ? "Posting..." : isInboundReturn ? "Post Return Delivery" : "Post Delivery"}
            </button>
          )}

          {canCreateReturn && (
            <button
              type="button"
              onClick={handleCreateReturn}
              disabled={saving}
              className="flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-5 py-2 text-xs font-bold uppercase text-amber-800 shadow-sm transition-all hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-70 hover:cursor-pointer"
            >
              <RotateCcw size={15} />
              Create Return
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


      <div className="mx-auto grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <DeliveryFormSection
            title="Delivery Note Header"
            description="Main document information and customer/warehouse references."
            fields={headerFields}
            formData={formData}
            disabled={isViewMode || saving}
            onChange={updateForm}
          />

          <DeliveryDetailSection
            title={isInboundReturn ? "Inbound Return Lines" : "Delivery Lines"}
            description={
              isInboundReturn
                ? "Returned products from the selected Return Sales Order. Enter only the received quantity, batch, and serial numbers."
                : "Delivered products to sales order lines, batches, and serial numbers."
            }
            fields={detailFields}
            details={formData.details}
            variantsMap={variantsMap}
            productOptions={selectOptions.products}
            inStockSerialMap={!isInboundReturn && serialLookupLoaded ? inStockSerialMap : undefined}
            disabled={isViewMode || saving}
            allowLineManagement={!isInboundReturn}
            onAdd={addDetail}
            onRemove={removeDetail}
            onChange={updateDetail}
          />
        </div>

        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
            <div className="mb-6 flex items-center gap-2">
              <Package size={18} className="text-accent-blue" />
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Delivery Summary</h3>
            </div>

            <div className="space-y-3">
              <DocumentQuantitySummary details={formData.details} quantityField="quantity" variant="sidebar" />
              <SummaryRow label="Status" value={formData.status} />
              <SummaryRow label="Delivery Type" value={formData.deliveryType} />
              <SummaryRow label={isInboundReturn ? "Return Sales Order" : "Sales Order"} value={formData.salesOrder || "—"} />
              <SummaryRow label="Lines" value={String(formData.details.length)} />
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}

function DeliveryFormSection<T extends object>({
  title,
  description,
  fields,
  formData,
  disabled,
  onChange,
}: {
  title: string;
  description?: string;
  fields: DeliveryFieldConfig[];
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

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {fields.map((field) => (
          <DeliveryField
            key={field.key}
            field={field}
            value={formData[field.key as keyof T]}
            disabled={disabled || Boolean(field.readOnly)}
            onChange={(value) => onChange(field.key as keyof T, value as T[keyof T])}
          />
        ))}
      </div>
    </div>
  );
}

function DeliveryDetailSection({
  title,
  description,
  fields,
  details,
  variantsMap,
  disabled,
  onAdd,
  onRemove,
  onChange,
  productOptions,
  inStockSerialMap,
  allowLineManagement,
}: {
  title: string;
  description: string;
  fields: DeliveryFieldConfig[];
  details: DeliveryDetailFormData[];
  variantsMap: Record<string, DeliverySelectOption[]>;
  productOptions: DeliverySelectOption[];
  inStockSerialMap?: Record<string, { productId: string; productName: string; serialNo: string }>;
  disabled: boolean;
  allowLineManagement: boolean;
  onAdd: () => void;
  onRemove: (detailId: number) => void;
  onChange: <K extends keyof DeliveryDetailFormData>(
    detailId: number,
    key: K,
    value: DeliveryDetailFormData[K],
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
              <span className="text-xs font-black uppercase tracking-widest text-slate-500">Line #{index + 1}</span>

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
                  <DeliveryField
                    field={field}
                    value={detail[field.key as keyof DeliveryDetailFormData]}
                    disabled={disabled || Boolean(field.readOnly)}
                    onChange={(value) =>
                      onChange(
                        detail.id,
                        field.key as keyof DeliveryDetailFormData,
                        value as DeliveryDetailFormData[keyof DeliveryDetailFormData],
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
                      <DeliveryField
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

              <SerialNumbersField
                values={detail.serialNumbers}
                disabled={disabled}
                quantity={Number(detail.quantity ?? 0)}
                productId={String(detail.product ?? "")}
                productName={getProductDisplayName(detail, productOptions)}
                serialRequired={isLineSerialTracked(detail, productOptions)}
                inStockSerialMap={inStockSerialMap}
                onChange={(serialNumbers) => onChange(detail.id, "serialNumbers", serialNumbers)}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function DeliveryField({
  field,
  value,
  disabled,
  onChange,
}: {
  field: DeliveryFieldConfig;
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
          value={String(value ?? "")}
          onChange={(event) => onChange(field.type === "number" ? Number(event.target.value) : event.target.value)}
          placeholder={field.placeholder ?? `Enter ${field.label.toLowerCase()}`}
          className={inputClasses}
        />
      )}
    </div>
  );
}

function normalizeSerialKey(serial: string) {
  return serial.trim().toLowerCase();
}

function getUniqueSerialNumbers(serials: string[] = []) {
  const seen = new Set<string>();
  const uniqueSerials: string[] = [];

  serials.forEach((serial) => {
    const trimmedSerial = String(serial).trim();
    const serialKey = normalizeSerialKey(trimmedSerial);
    if (!trimmedSerial || seen.has(serialKey)) return;
    seen.add(serialKey);
    uniqueSerials.push(trimmedSerial);
  });

  return uniqueSerials;
}

function SerialNumbersField({
  values,
  disabled,
  quantity,
  productId,
  productName,
  serialRequired,
  inStockSerialMap,
  onChange,
}: {
  values: string[];
  disabled: boolean;
  quantity: number;
  productId: string;
  productName: string;
  serialRequired: boolean;
  inStockSerialMap?: Record<string, { productId: string; productName: string; serialNo: string }>;
  onChange: (values: string[]) => void;
}) {
  const [serialInput, setSerialInput] = useState("");
  const uniqueSerials = getUniqueSerialNumbers(values);
  const requiredCount = Number.isInteger(quantity) && quantity > 0 ? quantity : 0;
  const serialCountText = serialRequired ? `${uniqueSerials.length}/${requiredCount || 0}` : String(uniqueSerials.length);
  const hasSerialCountError = serialRequired && uniqueSerials.length !== requiredCount;

  const serialMismatchErrors = useMemo(() => {
    if (!inStockSerialMap || !productId || disabled) return [] as { serial: string; message: string }[];
    const errors: { serial: string; message: string }[] = [];
    for (const serial of uniqueSerials) {
      const matched = inStockSerialMap[normalizeSerialKey(serial)];
      if (!matched) {
        errors.push({
          serial,
          message: `"${serial}" is not IN_STOCK in the selected warehouse.`,
        });
      } else if (matched.productId && String(matched.productId) !== String(productId)) {
        errors.push({
          serial,
          message: `"${serial}" belongs to "${matched.productName || `Product #${matched.productId}`}", not "${productName}".`,
        });
      }
    }
    return errors;
  }, [inStockSerialMap, productId, productName, uniqueSerials, disabled]);

  const invalidSerialKeys = useMemo(
    () => new Set(serialMismatchErrors.map((e) => normalizeSerialKey(e.serial))),
    [serialMismatchErrors],
  );

  const addSerials = () => {
    if (disabled) return;

    const currentSerials = getUniqueSerialNumbers(values);
    const existingSerialKeys = new Set(currentSerials.map(normalizeSerialKey));
    const nextSerials: string[] = [];

    serialInput
      .split(/[\s,]+/)
      .map((serial) => serial.trim())
      .filter(Boolean)
      .forEach((serial) => {
        const serialKey = normalizeSerialKey(serial);
        if (existingSerialKeys.has(serialKey)) return;
        existingSerialKeys.add(serialKey);
        nextSerials.push(serial);
      });

    if (nextSerials.length === 0) {
      if (currentSerials.length !== values.length) onChange(currentSerials);
      setSerialInput("");
      return;
    }

    onChange([...currentSerials, ...nextSerials]);
    setSerialInput("");
  };

  const removeSerial = (serial: string) => {
    if (disabled) return;
    const serialKey = normalizeSerialKey(serial);
    onChange(values.filter((item) => normalizeSerialKey(item) !== serialKey));
  };

  return (
    <div className="md:col-span-2">
      <div className="mb-1.5 ml-1 flex items-center justify-between gap-3">
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
          Serial Numbers
        </label>
        <span className={`rounded-full px-2 py-0.5 text-[10px] font-black uppercase ${hasSerialCountError ? "bg-red-50 text-red-600" : "bg-slate-100 text-slate-500"}`}>
          {serialRequired ? `Required ${serialCountText}` : `Optional ${serialCountText}`}
        </span>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-3">
        {uniqueSerials.length > 0 ? (
          <div className="mb-3 flex flex-wrap gap-2">
            {uniqueSerials.map((serial) => {
              const isInvalid = invalidSerialKeys.has(normalizeSerialKey(serial));
              return (
                <span
                  key={normalizeSerialKey(serial)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold ${
                    isInvalid
                      ? "border-red-200 bg-red-50 text-red-700"
                      : "border-blue-100 bg-blue-50 text-blue-700"
                  }`}
                >
                  {serial}
                  {!disabled && (
                    <button
                      type="button"
                      onClick={() => removeSerial(serial)}
                      className={`rounded-full transition-colors ${
                        isInvalid
                          ? "text-red-500 hover:text-red-800"
                          : "text-blue-500 hover:text-blue-800"
                      }`}
                    >
                      <X size={12} />
                    </button>
                  )}
                </span>
              );
            })}
          </div>
        ) : (
          <p className="mb-3 text-xs font-bold text-slate-400">No serial numbers added.</p>
        )}

        {serialMismatchErrors.length > 0 && (
          <div className="mb-3 rounded-xl border border-red-100 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 space-y-1">
            {serialMismatchErrors.map((err) => (
              <div key={err.serial}>{err.message}</div>
            ))}
          </div>
        )}

        {!disabled && (
          <div className="space-y-2">
            <textarea
              value={serialInput}
              onChange={(event) => setSerialInput(event.target.value)}
              onKeyDown={(event) => {
                if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
                  event.preventDefault();
                  addSerials();
                }
              }}
              placeholder="Paste serials here. Enter, space, or comma will create separate serials."
              rows={4}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5"
            />

            <div className="flex items-center justify-between gap-3">
              <p className="text-[11px] font-medium text-slate-400">
                {serialRequired
                  ? `${productName} is serial tracked. Quantity ${requiredCount || quantity} requires exactly ${requiredCount || quantity} unique serial number${Number(quantity) === 1 ? "" : "s"}.`
                  : "Example: SN-001 SN-002 or paste one serial per line. Duplicate serials are ignored."}
              </p>
              <button type="button" onClick={addSerials} className="shrink-0 rounded-xl bg-accent-blue px-4 py-2.5 text-xs font-bold uppercase text-white transition-all hover:bg-blue-700 hover:cursor-pointer">
                Add Serials
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value: string; }) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-3">
      <span className="text-[10px] font-bold uppercase text-slate-500">{label}</span>
      <span className="max-w-[180px] truncate text-right text-xs font-bold text-slate-800">
        {String(value ?? "—").replaceAll("_", " ")}
      </span>
    </div>
  );
}
