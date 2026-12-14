"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Plus, Save, Trash2, Undo2, AlertCircle, Loader2 } from "lucide-react";
import SearchableSelect from "@/components/ui/SearchableSelect";
import type {
  RestaurantOrderFormData,
  RestaurantOrderDetailFormData,
  RestaurantPaymentFormData,
  RestaurantFieldConfig,
  RestaurantOrderType,
  RestaurantOrderStatus,
  PaymentMode,
} from "@/types/restaurant-pos/restaurant";
import {
  emptyRestaurantFormData,
  createRestaurantDetail,
  createRestaurantPayment,
  restaurantSelectOptions,
} from "@/services/restaurant-pos/restaurant-service";
import { fetchBusinessPartnerOptions } from "@/services/inventory/business-partner-service";
import { fetchWarehouseOptions } from "@/services/inventory/warehouse-service";
import { fetchLocationOptions } from "@/services/organizations/location-service";
import type { InventorySelectOption } from "@/types/inventory/inventory";
import { api } from "@/utils/api.service";
import { calculateLineVat } from "@/utils/vat-calculator";

export type ManageMode = "create" | "edit" | "view";

export interface ReturnsFormProps {
  mode?: ManageMode;
  id?: string | number | null;
}

interface RefOrderItem {
  id?: number;
  productId: number;
  productName: string;
  quantity: number;
  unitPrice: number;
  vatRate?: number;
  isVatInclusive?: boolean;
  vatTotal?: number;
  lineTotal: number;
}

interface RefOrderRecord {
  id: number;
  orderNo: string;
  orderDate?: string;
  orderType?: string;
  customerId?: number | null;
  customerName?: string;
  walkInCustomerName?: string;
  walkInCustomerPhone?: string;
  warehouseId?: number | null;
  warehouseName?: string;
  locationId?: number | null;
  totalAmount?: number;
  details: RefOrderItem[];
}

interface RawOrderDetail {
  id?: number;
  productId?: number | string;
  productName?: string;
  product?: { id?: number | string; name?: string } | number | string;
  quantity?: number | string;
  unitPrice?: number | string;
  vatRate?: number | string;
  isVatInclusive?: boolean;
  lineTotal?: number | string;
  status?: string;
}

interface RawPayment {
  id?: number;
  paymentMode?: PaymentMode;
  amount?: number | string;
  referenceNumber?: string;
}

interface RawOrderResponse {
  id?: number;
  orderNo?: string;
  orderDate?: string;
  orderType?: RestaurantOrderType;
  status?: RestaurantOrderStatus;
  type?: string;
  referenceOrderId?: number | string;
  customerId?: number | null;
  customerName?: string;
  customer?: { id?: number; name?: string } | null;
  walkInCustomerName?: string;
  walkInCustomerPhone?: string;
  warehouseId?: number | null;
  warehouseName?: string;
  warehouse?: { id?: number; name?: string } | null;
  locationId?: number | null;
  location?: { id?: number; name?: string } | null;
  totalAmount?: number | string;
  details?: RawOrderDetail[];
  payments?: RawPayment[];
}

interface OrderApiResult<T> {
  success: boolean;
  data?: T | null;
  message?: string;
}

const statusOptions = [
  { value: "NEW", label: "New Refund" },
  { value: "PAID", label: "Refund Settled" },
  { value: "CANCELLED", label: "Voided" },
];

const paymentModeOptions = [
  { value: "CASH", label: "Cash" },
  { value: "CARD", label: "Card" },
  { value: "MFS", label: "MFS (bKash/Nagad)" },
  { value: "ADVANCE_RECEIPT", label: "Advance Receipt / Deposit" },
  { value: "DUE", label: "Due / Credit" },
];

function normalizeRefOrder(raw: RawOrderResponse): RefOrderRecord {
  const details: RefOrderItem[] = Array.isArray(raw?.details)
    ? raw.details.map((d) => {
        const prodObj =
          typeof d.product === "object" && d.product !== null ? d.product : null;
        const pid = Number(
          d.productId || prodObj?.id || (typeof d.product !== "object" ? d.product : 0) || 0
        );
        const qty = Number(d.quantity || 1);
        const price = Number(d.unitPrice || 0);
        const vatRate = Number(d.vatRate || 0);
        const isVatInclusive = Boolean(d.isVatInclusive);
        const vatRes = calculateLineVat(qty, price, 0, vatRate, isVatInclusive);
        return {
          id: d.id,
          productId: pid,
          productName: d.productName || prodObj?.name || `Item #${pid}`,
          quantity: qty,
          unitPrice: price,
          vatRate,
          isVatInclusive,
          vatTotal: vatRes.vatTotal,
          lineTotal: Number(d.lineTotal ?? vatRes.lineTotal),
        };
      })
    : [];

  return {
    id: Number(raw.id || 0),
    orderNo: raw.orderNo || `ORD-${raw.id}`,
    orderDate: raw.orderDate,
    orderType: raw.orderType || "DINE_IN",
    customerId: raw.customerId ?? raw.customer?.id ?? null,
    customerName: raw.customerName || raw.customer?.name || "",
    walkInCustomerName: raw.walkInCustomerName || "",
    walkInCustomerPhone: raw.walkInCustomerPhone || "",
    warehouseId: raw.warehouseId ?? raw.warehouse?.id ?? null,
    warehouseName: raw.warehouseName || raw.warehouse?.name || "",
    locationId: raw.locationId ?? raw.location?.id ?? null,
    totalAmount: Number(raw.totalAmount || 0),
    details,
  };
}

function ReturnsFormContent({ mode: propMode, id: propId }: ReturnsFormProps = {}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const mode = (propMode ?? searchParams.get("mode") ?? "create") as ManageMode;
  const id = propId ?? searchParams.get("id");

  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";

  const [formData, setFormData] = useState<RestaurantOrderFormData>(
    emptyRestaurantFormData("RETURN")
  );
  const [loading, setLoading] = useState(false);
  const [loadingRefOrder, setLoadingRefOrder] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [customerOptions, setCustomerOptions] = useState<{ value: string; label: string }[]>([]);
  const [warehouseOptions, setWarehouseOptions] = useState<InventorySelectOption[]>([]);
  const [locationOptions, setLocationOptions] = useState<InventorySelectOption[]>([]);
  const [refOrders, setRefOrders] = useState<RefOrderRecord[]>([]);
  const [selectedRefOrder, setSelectedRefOrder] = useState<RefOrderRecord | null>(null);

  // 1. Load reference orders, customers, and warehouses on mount
  useEffect(() => {
    let cancelled = false;

    const loadDependencies = async () => {
      try {
        const ordersRequest: Promise<OrderApiResult<RawOrderResponse[]>> = api
          .get("/api/v1/pos/restaurant/orders")
          .catch(() => ({ success: false, data: [] }));
        const [custs, whs, locs, ordersRes] = await Promise.all([
          fetchBusinessPartnerOptions("CUSTOMER").catch(() => []),
          fetchWarehouseOptions().catch(() => []),
          fetchLocationOptions().catch(() => []),
          ordersRequest,
        ]);

        if (cancelled) return;

        setLocationOptions(locs);

        const walkInOption = { value: "", label: "Walk-in Customer (Default)" };
        if (Array.isArray(custs) && custs.length > 0) {
          setCustomerOptions([
            walkInOption,
            ...custs.map((c) => ({ value: String(c.value), label: c.label })),
          ]);
        } else {
          setCustomerOptions([walkInOption, ...restaurantSelectOptions.customers]);
        }

        if (Array.isArray(whs) && whs.length > 0) {
          setWarehouseOptions(whs);
        } else {
          setWarehouseOptions(restaurantSelectOptions.warehouses);
        }

        if (ordersRes.success && Array.isArray(ordersRes.data)) {
          const salesOrders = ordersRes.data
            .filter((o) => o.type !== "RETURN" && o.status !== "CANCELLED")
            .map(normalizeRefOrder);
          setRefOrders(salesOrders);
        }
      } catch (err) {
        console.error("Failed to load restaurant return dependencies", err);
      }
    };

    void loadDependencies();
    return () => {
      cancelled = true;
    };
  }, []);

  // 2. Load existing return order if edit/view mode
  useEffect(() => {
    let cancelled = false;

    const loadReturnOrder = async () => {
      if (mode === "create" || !id) {
        if (!cancelled) {
          setFormData(emptyRestaurantFormData("RETURN"));
          setSelectedRefOrder(null);
        }
        return;
      }

      setLoading(true);
      setError(null);
      try {
        const res: OrderApiResult<RawOrderResponse> = await api.get(`/api/v1/pos/restaurant/orders/${id}`);
        if (cancelled) return;

        if (res.success && res.data) {
          const d = res.data;
          const dateStr = d.orderDate
            ? String(d.orderDate).split("T")[0]
            : new Date().toISOString().split("T")[0];
          const refId = d.referenceOrderId ? String(d.referenceOrderId) : "";

          if (refId) {
            const refRes: OrderApiResult<RawOrderResponse> = await api
              .get(`/api/v1/pos/restaurant/orders/${refId}`)
              .catch(() => ({ success: false, data: null }));
            if (!cancelled && refRes.success && refRes.data) {
              setSelectedRefOrder(normalizeRefOrder(refRes.data));
            }
          }

          if (cancelled) return;
          setFormData({
            id: d.id,
            orderNo: d.orderNo || `RTN-${d.id}`,
            orderDate: dateStr,
            orderType: d.orderType || "DINE_IN",
            status: d.status || "PAID",
            type: "RETURN",
            referenceOrderId: refId,
            customer: d.customerId ? String(d.customerId) : "",
            walkInCustomerName: d.walkInCustomerName || "",
            walkInCustomerPhone: d.walkInCustomerPhone || "",
            warehouse: d.warehouseId ? String(d.warehouseId) : "",
            location: d.locationId ? String(d.locationId) : "",
            totalAmount: Number(d.totalAmount || 0),
            details:
              Array.isArray(d.details) && d.details.length > 0
                ? d.details.map((item, idx) => {
                    const prodObj =
                      typeof item.product === "object" && item.product !== null
                        ? item.product
                        : null;
                    const prodId =
                      item.productId ||
                      prodObj?.id ||
                      (typeof item.product !== "object" ? item.product : "");
                    return {
                      id: item.id || idx + 1,
                      product: String(prodId || ""),
                      quantity: Number(item.quantity || 1),
                      unitPrice: Number(item.unitPrice || 0),
                      lineTotal: Number(
                        item.lineTotal ||
                          Number(
                            (Number(item.quantity || 1) * Number(item.unitPrice || 0)).toFixed(2)
                          )
                      ),
                      status: item.status || "PENDING",
                    };
                  })
                : [createRestaurantDetail(1)],
            payments:
              Array.isArray(d.payments) && d.payments.length > 0
                ? d.payments.map((p, idx) => ({
                    id: p.id || idx + 1,
                    paymentMode: p.paymentMode || "CASH",
                    amount: Number(p.amount || 0),
                    referenceNumber: p.referenceNumber || "",
                  }))
                : [
                    {
                      id: 1,
                      paymentMode: "CASH",
                      amount: Number(d.totalAmount || 0),
                      referenceNumber: "",
                    },
                  ],
          });
        } else {
          setError(res.message || "Failed to load refund order.");
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load refund order.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void loadReturnOrder();
    return () => {
      cancelled = true;
    };
  }, [id, mode]);

  const pageTitle = useMemo(() => {
    if (isViewMode) return "View Restaurant Refund";
    if (isEditMode) return "Edit Restaurant Refund";
    return "Create New Restaurant Refund";
  }, [isEditMode, isViewMode]);

  // Reference Order select options
  const referenceOrderOptions = useMemo(() => {
    const list = refOrders.map((o) => {
      const custLabel = o.customerId
        ? o.customerName || `Customer #${o.customerId}`
        : o.walkInCustomerName
        ? `Walk-in: ${o.walkInCustomerName}${o.walkInCustomerPhone ? ` (${o.walkInCustomerPhone})` : ""}`
        : "Walk-in Customer";
      return {
        value: String(o.id),
        label: `${o.orderNo} — ${custLabel} (৳${Number(o.totalAmount || 0).toFixed(2)})`,
      };
    });

    if (
      formData.referenceOrderId &&
      !list.some((opt) => opt.value === String(formData.referenceOrderId))
    ) {
      list.unshift({
        value: String(formData.referenceOrderId),
        label: selectedRefOrder
          ? `${selectedRefOrder.orderNo} (৳${Number(selectedRefOrder.totalAmount || 0).toFixed(2)})`
          : `Order #${formData.referenceOrderId}`,
      });
    }
    return list;
  }, [refOrders, formData.referenceOrderId, selectedRefOrder]);

  const currentCustomerOptions = useMemo(() => {
    const list = [...customerOptions];
    if (
      formData.customer &&
      String(formData.customer).trim() !== "" &&
      !list.some((c) => String(c.value) === String(formData.customer))
    ) {
      list.push({
        value: String(formData.customer),
        label:
          selectedRefOrder?.customerName || `Customer #${formData.customer}`,
      });
    }
    return list;
  }, [customerOptions, formData.customer, selectedRefOrder]);

  const currentWarehouseOptions = useMemo(() => {
    const list = [...warehouseOptions];
    if (
      formData.warehouse &&
      !list.some((w) => String(w.value) === String(formData.warehouse))
    ) {
      list.unshift({
        value: String(formData.warehouse),
        label:
          selectedRefOrder?.warehouseName || `Warehouse #${formData.warehouse}`,
      });
    }
    return list;
  }, [warehouseOptions, formData.warehouse, selectedRefOrder]);

  const isBinManagedWarehouse = useMemo(() => {
    if (!formData.warehouse) return false;
    return Boolean(
      warehouseOptions.find((w) => String(w.value) === String(formData.warehouse))?.binManaged,
    );
  }, [warehouseOptions, formData.warehouse]);

  const currentLocationOptions = useMemo(() => {
    const filtered = formData.warehouse
      ? locationOptions.filter(
          (loc) => !loc.warehouseId || String(loc.warehouseId) === String(formData.warehouse),
        )
      : [];
    const list = filtered.map((loc) => ({ value: String(loc.value), label: loc.label }));
    if (formData.location && !list.some((l) => String(l.value) === String(formData.location))) {
      list.unshift({ value: String(formData.location), label: `Bin #${formData.location}` });
    }
    return list;
  }, [locationOptions, formData.warehouse, formData.location]);

  // Refunded Items dropdown options populated from the selected Reference Order's items
  const referenceItemOptions = useMemo(() => {
    if (!selectedRefOrder || !Array.isArray(selectedRefOrder.details)) {
      return [];
    }
    return selectedRefOrder.details.map((item) => ({
      value: String(item.productId),
      label: `${item.productName} (Ordered: ${item.quantity} × ৳${item.unitPrice})`,
    }));
  }, [selectedRefOrder]);

  const isWalkInCustomer = !formData.customer || String(formData.customer).trim() === "";

  const headerFields: RestaurantFieldConfig[] = useMemo(() => {
    const base: RestaurantFieldConfig[] = [
      { key: "orderNo", label: "Refund No", type: "text" },
      { key: "orderDate", label: "Refund Date", type: "date" },
      {
        key: "referenceOrderId",
        label: "Reference Order",
        type: "select",
        searchable: true,
        options: referenceOrderOptions,
      },
      {
        key: "customer",
        label: "Customer",
        type: "select",
        searchable: true,
        options: currentCustomerOptions,
      },
    ];

    if (isWalkInCustomer) {
      base.push(
        {
          key: "walkInCustomerName",
          label: "Walk-in Customer Name",
          type: "text",
          placeholder: "Walk-in customer name",
        },
        {
          key: "walkInCustomerPhone",
          label: "Walk-in Customer Mobile No.",
          type: "text",
          placeholder: "Mobile number",
        }
      );
    }

    base.push(
      {
        key: "warehouse",
        label: "Return Kitchen/Warehouse",
        type: "select",
        searchable: true,
        options: currentWarehouseOptions,
      },
      {
        key: "location",
        label: isBinManagedWarehouse ? "Return Bin / Location *" : "Return Bin / Location",
        type: "select",
        searchable: true,
        options: currentLocationOptions,
      },
      { key: "status", label: "Status", type: "select", options: statusOptions }
    );

    return base;
  }, [
    referenceOrderOptions,
    currentCustomerOptions,
    currentWarehouseOptions,
    currentLocationOptions,
    isBinManagedWarehouse,
    isWalkInCustomer,
  ]);

  const lineFields: RestaurantFieldConfig[] = useMemo(
    () => [
      {
        key: "product",
        label: "Menu Item (From Reference Order)",
        type: "select",
        searchable: true,
        options: referenceItemOptions,
      },
      { key: "quantity", label: "Refund Qty", type: "number" },
      { key: "unitPrice", label: "Unit Price (৳)", type: "number" },
      { key: "lineTotal", label: "Refund Line Total (৳)", type: "number" },
    ],
    [referenceItemOptions]
  );

  const paymentFields: RestaurantFieldConfig[] = useMemo(
    () => [
      { key: "paymentMode", label: "Refund Mode", type: "select", options: paymentModeOptions },
      { key: "amount", label: "Refund Amount (৳)", type: "number" },
      { key: "referenceNumber", label: "Ref Number (Card/MFS)", type: "text" },
    ],
    []
  );

  // Handle selecting a Reference Order
  const handleSelectReferenceOrder = async (refOrderIdStr: string) => {
    setError(null);
    if (!refOrderIdStr) {
      setSelectedRefOrder(null);
      setFormData((prev) => ({
        ...prev,
        referenceOrderId: "",
        customer: "",
        walkInCustomerName: "",
        walkInCustomerPhone: "",
        warehouse: "",
        totalAmount: 0,
        details: [createRestaurantDetail(1)],
        payments: [createRestaurantPayment(1)],
      }));
      return;
    }

    setLoadingRefOrder(true);
    try {
      let refOrder = refOrders.find((o) => String(o.id) === String(refOrderIdStr)) || null;
      const res: OrderApiResult<RawOrderResponse> = await api
        .get(`/api/v1/pos/restaurant/orders/${refOrderIdStr}`)
        .catch(() => ({ success: false, data: null }));

      if (res.success && res.data) {
        refOrder = normalizeRefOrder(res.data);
      }

      if (!refOrder) {
        setError("Could not load details for the selected Reference Order.");
        return;
      }

      const resolvedOrder = refOrder;
      setSelectedRefOrder(resolvedOrder);

      // Build initial refund lines from the reference order's items
      const mappedDetails: RestaurantOrderDetailFormData[] =
        resolvedOrder.details.length > 0
          ? resolvedOrder.details.map((item, idx) => {
              const qty = Number(item.quantity || 1);
              const price = Number(item.unitPrice || 0);
              const lineTotal = Number((qty * price).toFixed(2));
              return {
                id: idx + 1,
                product: String(item.productId),
                quantity: qty,
                unitPrice: price,
                lineTotal,
              };
            })
          : [createRestaurantDetail(1)];

      const totalAmount = Number(
        mappedDetails.reduce((sum, d) => sum + Number(d.lineTotal || 0), 0).toFixed(2)
      );

      setFormData((prev) => ({
        ...prev,
        referenceOrderId: String(resolvedOrder.id),
        orderType: (resolvedOrder.orderType as RestaurantOrderType) || prev.orderType || "DINE_IN",
        customer: resolvedOrder.customerId ? String(resolvedOrder.customerId) : "",
        walkInCustomerName: resolvedOrder.customerId
          ? ""
          : resolvedOrder.walkInCustomerName || "",
        walkInCustomerPhone: resolvedOrder.customerId
          ? ""
          : resolvedOrder.walkInCustomerPhone || "",
        warehouse: resolvedOrder.warehouseId ? String(resolvedOrder.warehouseId) : "",
        location: resolvedOrder.locationId ? String(resolvedOrder.locationId) : "",
        details: mappedDetails,
        totalAmount,
        payments: [
          {
            id: prev.payments[0]?.id || 1,
            paymentMode: prev.payments[0]?.paymentMode || "CASH",
            amount: totalAmount,
            referenceNumber: prev.payments[0]?.referenceNumber || "",
          },
        ],
      }));
    } finally {
      setLoadingRefOrder(false);
    }
  };

  const updateForm = (key: string, value: string | number | undefined) => {
    if (key === "referenceOrderId") {
      void handleSelectReferenceOrder(String(value || ""));
      return;
    }

    if (key === "customer") {
      const custVal = String(value || "");
      if (custVal === "" && selectedRefOrder && !selectedRefOrder.customerId) {
        setFormData((prev) => ({
          ...prev,
          customer: "",
          walkInCustomerName:
            prev.walkInCustomerName || selectedRefOrder.walkInCustomerName || "",
          walkInCustomerPhone:
            prev.walkInCustomerPhone || selectedRefOrder.walkInCustomerPhone || "",
        }));
        return;
      }
    }

    setFormData((prev) => ({
      ...prev,
      [key]: value,
      ...(key === "warehouse" && String(value || "") !== String(prev.warehouse || "") ? { location: "" } : {}),
    }));
  };

  const updateDetail = (detailId: number, key: string, value: string | number) => {
    setFormData((prev) => {
      const details = prev.details.map((detail) => {
        if (detail.id !== detailId) return detail;
        const updated = { ...detail, [key]: value };

        // When selecting an item from the Reference Order dropdown, populate unitPrice & calculate lineTotal
        if (key === "product") {
          const refLine = selectedRefOrder?.details.find(
            (item) => String(item.productId) === String(value)
          );
          if (refLine) {
            const unitPrice = Number(refLine.unitPrice || 0);
            const currentQty = Number(updated.quantity || 0);
            const defaultQty =
              currentQty > 0 && currentQty <= refLine.quantity
                ? currentQty
                : Number(refLine.quantity || 1);
            updated.unitPrice = unitPrice;
            updated.quantity = defaultQty;
            updated.vatRate = refLine.vatRate ?? 0;
            updated.isVatInclusive = Boolean(refLine.isVatInclusive);
            const vatRes = calculateLineVat(defaultQty, unitPrice, 0, updated.vatRate, updated.isVatInclusive);
            updated.vatTotal = vatRes.vatTotal;
            updated.lineTotal = vatRes.lineTotal;
          } else {
            updated.unitPrice = 0;
            updated.vatTotal = 0;
            updated.lineTotal = 0;
          }
          return updated;
        }

        if (key === "quantity" || key === "unitPrice") {
          const qty = Math.max(0, Number(updated.quantity ?? 0));
          const price = Math.max(0, Number(updated.unitPrice ?? 0));
          const rate = Number(updated.vatRate ?? 0);
          const inclusive = Boolean(updated.isVatInclusive);
          const vatRes = calculateLineVat(qty, price, 0, rate, inclusive);
          return {
            ...updated,
            vatTotal: vatRes.vatTotal,
            lineTotal: vatRes.lineTotal,
          };
        }

        return updated;
      });

      let subTotal = 0;
      let vatTotal = 0;
      let totalAmount = 0;
      for (const d of details) {
        const vatRes = calculateLineVat(Number(d.quantity || 0), Number(d.unitPrice || 0), 0, Number(d.vatRate || 0), Boolean(d.isVatInclusive));
        subTotal += vatRes.baseAmount;
        vatTotal += vatRes.vatTotal;
        totalAmount += vatRes.lineTotal;
      }
      totalAmount = Number(totalAmount.toFixed(2));

      const payments =
        prev.payments.length === 1
          ? [{ ...prev.payments[0], amount: totalAmount }]
          : prev.payments;

      return {
        ...prev,
        details,
        subTotal: Number(subTotal.toFixed(2)),
        vatTotal: Number(vatTotal.toFixed(2)),
        totalAmount,
        payments
      };
    });
  };

  const updatePayment = (paymentId: number, key: string, value: string | number) => {
    setFormData((prev) => {
      const payments = prev.payments.map((p) =>
        p.id === paymentId ? ({ ...p, [key]: value } as RestaurantPaymentFormData) : p
      );
      return { ...prev, payments };
    });
  };

  const addDetail = () =>
    setFormData((prev) => ({
      ...prev,
      details: [...prev.details, createRestaurantDetail(Date.now())],
    }));

  const removeDetail = (detailId: number) =>
    setFormData((prev) => {
      const filtered = prev.details.filter((d) => d.id !== detailId);
      const details = filtered.length ? filtered : [createRestaurantDetail(1)];
      const totalAmount = Number(
        details.reduce((sum, d) => sum + Number(d.lineTotal ?? 0), 0).toFixed(2)
      );
      const payments =
        prev.payments.length === 1
          ? [{ ...prev.payments[0], amount: totalAmount }]
          : prev.payments;
      return { ...prev, details, totalAmount, payments };
    });

  const addPayment = () =>
    setFormData((prev) => ({
      ...prev,
      payments: [...prev.payments, createRestaurantPayment(Date.now())],
    }));

  const removePayment = (paymentId: number) =>
    setFormData((prev) => {
      const payments = prev.payments.filter((p) => p.id !== paymentId);
      return {
        ...prev,
        payments: payments.length ? payments : [createRestaurantPayment(1)],
      };
    });

  const validateAgainstReferenceOrder = (): string | null => {
    if (!formData.referenceOrderId) {
      return "You must select a Reference Order to perform a refund.";
    }
    const validLines = formData.details.filter(
      (d) => Boolean(d.product) && Number(d.quantity) > 0
    );
    if (validLines.length === 0) {
      return "Please select at least one item from the Reference Order with a valid refund quantity.";
    }
    if (selectedRefOrder && selectedRefOrder.details.length > 0) {
      const requestedByProduct = new Map<string, number>();
      for (const line of validLines) {
        const key = String(line.product);
        requestedByProduct.set(
          key,
          (requestedByProduct.get(key) || 0) + Number(line.quantity || 0)
        );
      }

      for (const [prodId, reqQty] of requestedByProduct.entries()) {
        const refItems = selectedRefOrder.details.filter(
          (item) => String(item.productId) === prodId
        );
        if (refItems.length === 0) {
          return `Selected item #${prodId} does not belong to Reference Order ${selectedRefOrder.orderNo}.`;
        }
        const orderedQty = refItems.reduce(
          (sum, item) => sum + Number(item.quantity || 0),
          0
        );
        if (reqQty > orderedQty) {
          return `Refund quantity (${reqQty}) for "${refItems[0].productName}" cannot exceed ordered quantity (${orderedQty}) in ${selectedRefOrder.orderNo}.`;
        }
      }
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isViewMode) {
      router.back();
      return;
    }

    const validationError = validateAgainstReferenceOrder();
    if (validationError) {
      setError(validationError);
      return;
    }

    try {
      setSaving(true);
      setError(null);

      const custId =
        formData.customer && !isNaN(Number(formData.customer))
          ? Number(formData.customer)
          : null;
      const whId =
        formData.warehouse && !isNaN(Number(formData.warehouse))
          ? Number(formData.warehouse)
          : null;
      const locId =
        formData.location && !isNaN(Number(formData.location))
          ? Number(formData.location)
          : null;

      if (isBinManagedWarehouse && !locId) {
        setError("Return Bin / Location is required for this bin-managed Kitchen/Warehouse.");
        setSaving(false);
        return;
      }

      const refOrderId =
        formData.referenceOrderId && !isNaN(Number(formData.referenceOrderId))
          ? Number(formData.referenceOrderId)
          : null;

      const payload = {
        id: formData.id || (isEditMode && id ? Number(id) : undefined),
        orderNo: formData.orderNo || `RTN-${Date.now()}`,
        orderDate: formData.orderDate
          ? `${formData.orderDate}T12:00:00`
          : new Date().toISOString(),
        orderType: formData.orderType || "DINE_IN",
        type: "RETURN",
        status: formData.status || "PAID",
        referenceOrderId: refOrderId,
        customerId: custId,
        customer: custId ? { id: custId } : null,
        walkInCustomerName: custId ? null : formData.walkInCustomerName || null,
        walkInCustomerPhone: custId ? null : formData.walkInCustomerPhone || null,
        warehouseId: whId,
        warehouse: whId ? { id: whId } : null,
        locationId: locId,
        location: locId ? { id: locId } : null,
        totalAmount: Number(formData.totalAmount || 0),
        details: formData.details
          .filter((d) => Boolean(d.product) && Number(d.quantity) > 0)
          .map((d) => {
            const pId = Number(d.product);
            return {
              id:
                isEditMode && typeof d.id === "number" && d.id < 1000000000
                  ? d.id
                  : undefined,
              productId: pId,
              product: { id: pId },
              quantity: Number(d.quantity || 1),
              unitPrice: Number(d.unitPrice || 0),
              lineTotal: Number(d.lineTotal || 0),
              status: "SERVED",
            };
          }),
        payments: formData.payments
          .filter((p) => Number(p.amount) > 0)
          .map((p) => ({
            paymentMode: p.paymentMode || "CASH",
            amount: Number(p.amount || 0),
            referenceNumber: p.referenceNumber || null,
          })),
      };

      const res = await api.post("/api/v1/pos/restaurant/orders", payload);
      if (res.success) {
        router.push("/restaurant-pos/returns");
      } else {
        setError(res.message || "Failed to save restaurant refund.");
      }
    } catch (err) {
      console.error("Failed to save restaurant refund:", err);
      setError(err instanceof Error ? err.message : "Failed to save restaurant refund.");
    } finally {
      setSaving(false);
    }
  };

  const totalPayment = Number(
    formData.payments.reduce((sum, p) => sum + Number(p.amount ?? 0), 0).toFixed(2)
  );

  if (loading) {
    return (
      <div className="flex h-96 flex-col items-center justify-center gap-3 font-sans text-slate-500">
        <Loader2 size={32} className="animate-spin text-red-600" />
        <span className="text-sm font-semibold">Loading refund data...</span>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="min-h-screen bg-white px-10 pb-36 font-sans">
      <div className="sticky left-0 right-0 top-0 z-10 mx-auto flex items-center justify-between bg-white py-10">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">{pageTitle}</h1>
          {selectedRefOrder && (
            <p className="mt-0.5 text-xs font-medium text-slate-500">
              Reference Order:{" "}
              <span className="font-semibold text-slate-700">{selectedRefOrder.orderNo}</span>
              {" · "}
              Customer:{" "}
              <span className="font-semibold text-slate-700">
                {selectedRefOrder.customerId
                  ? selectedRefOrder.customerName || `Customer #${selectedRefOrder.customerId}`
                  : selectedRefOrder.walkInCustomerName
                  ? `${selectedRefOrder.walkInCustomerName}${
                      selectedRefOrder.walkInCustomerPhone
                        ? ` (${selectedRefOrder.walkInCustomerPhone})`
                        : ""
                    }`
                  : "Walk-in Customer"}
              </span>
            </p>
          )}
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="flex items-center gap-2 rounded-lg px-5 py-2 text-xs font-bold uppercase text-slate-500 hover:bg-slate-50"
          >
            <Undo2 size={16} /> Back
          </button>
          {!isViewMode && (
            <button
              type="submit"
              disabled={saving || loadingRefOrder}
              className="flex items-center gap-2 rounded-lg bg-red-600 px-5 py-2 text-xs font-bold uppercase text-white hover:bg-red-700 disabled:opacity-50"
            >
              {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
              {saving ? "Saving..." : "Save Refund"}
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="mb-6 flex items-center gap-2 rounded-lg border border-red-100 bg-red-50 p-4 text-sm font-semibold text-red-600">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      <div className="mx-auto grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <FormSection
            title="Refund Header"
            fields={headerFields}
            formData={formData as unknown as Record<string, string | number | undefined>}
            disabled={isViewMode}
            onChange={updateForm}
          />
          <ListSection
            title="Refunded Items"
            fields={lineFields}
            data={formData.details as unknown as Array<Record<string, string | number | undefined> & { id: number }>}
            disabled={isViewMode || !formData.referenceOrderId}
            emptyHint={
              !formData.referenceOrderId
                ? "Select a Reference Order above to populate refundable items."
                : undefined
            }
            onAdd={addDetail}
            onRemove={removeDetail}
            onChange={updateDetail}
          />
          <ListSection
            title="Refunds Issued"
            fields={paymentFields}
            data={formData.payments as unknown as Array<Record<string, string | number | undefined> & { id: number }>}
            disabled={isViewMode}
            onAdd={addPayment}
            onRemove={removePayment}
            onChange={updatePayment}
          />
        </div>

        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <h3 className="mb-6 text-sm font-bold uppercase text-slate-800">Refund Summary</h3>
            <div className="space-y-3 text-xs text-slate-500">
              <div className="flex justify-between rounded-xl bg-slate-50 p-4">
                <span className="font-bold">Refund Subtotal (Excl. VAT)</span>
                <span className="font-bold text-slate-700">৳{formData.subTotal ?? (formData.totalAmount - (formData.vatTotal ?? 0)).toFixed(2)}</span>
              </div>
              <div className="flex justify-between rounded-xl bg-slate-50 p-4">
                <span className="font-bold">Refund VAT</span>
                <span className="font-bold text-slate-700">৳{formData.vatTotal ?? 0}</span>
              </div>
              <div className="flex justify-between rounded-xl bg-slate-50 p-4">
                <span className="font-bold">Total Refund Due</span>
                <span className="font-black text-red-600">৳{formData.totalAmount}</span>
              </div>
              <div className="flex justify-between rounded-xl bg-slate-50 p-4">
                <span className="font-bold">Total Refund Issued</span>
                <span className="font-black text-red-600">৳{totalPayment}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}

export default function ReturnsForm(props: ReturnsFormProps = {}) {
  return (
    <React.Suspense
      fallback={
        <div className="min-h-screen bg-white p-10 text-center text-sm text-slate-400">
          Loading refund form...
        </div>
      }
    >
      <ReturnsFormContent {...props} />
    </React.Suspense>
  );
}

interface FormSectionProps {
  title: string;
  fields: RestaurantFieldConfig[];
  formData: Record<string, string | number | undefined>;
  disabled: boolean;
  onChange: (key: string, value: string | number | undefined) => void;
}

function FormSection({ title, fields, formData, disabled, onChange }: FormSectionProps) {
  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm">
      <h3 className="mb-6 text-sm font-bold uppercase tracking-tight text-slate-800">{title}</h3>
      <div className="grid grid-cols-2 gap-6">
        {fields.map((field) => (
          <div key={field.key} className={field.colSpan === "full" ? "col-span-2" : ""}>
            <Field
              field={field}
              value={formData[field.key]}
              disabled={disabled}
              onChange={(v) => onChange(field.key, v)}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

interface ListSectionProps {
  title: string;
  fields: RestaurantFieldConfig[];
  data: Array<Record<string, string | number | undefined> & { id: number }>;
  disabled: boolean;
  emptyHint?: string;
  onAdd: () => void;
  onRemove: (id: number) => void;
  onChange: (id: number, key: string, value: string | number) => void;
}

function ListSection({
  title,
  fields,
  data,
  disabled,
  emptyHint,
  onAdd,
  onRemove,
  onChange,
}: ListSectionProps) {
  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">{title}</h3>
          {emptyHint && <p className="mt-1 text-xs text-slate-400">{emptyHint}</p>}
        </div>
        {!disabled && (
          <button
            type="button"
            onClick={onAdd}
            className="rounded bg-slate-800 px-3 py-1.5 text-xs font-bold uppercase text-white"
          >
            <Plus size={14} className="mr-1 inline" />
            Add
          </button>
        )}
      </div>
      <div className="space-y-4">
        {data.map((item, idx) => (
          <div key={item.id} className="rounded-xl bg-slate-50 p-4">
            <div className="mb-4 flex justify-between text-xs font-bold uppercase text-slate-500">
              <span>Item #{idx + 1}</span>
              {!disabled && data.length > 1 && (
                <button
                  type="button"
                  onClick={() => onRemove(item.id)}
                  className="erp-delete-icon-button"
                >
                  <Trash2 size={16} />
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-4">
              {fields.map((f) => (
                <Field
                  key={f.key}
                  field={f}
                  value={item[f.key]}
                  disabled={disabled}
                  onChange={(v) => onChange(item.id, f.key, v)}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

interface FieldProps {
  field: RestaurantFieldConfig;
  value: string | number | undefined;
  disabled: boolean;
  onChange: (value: string | number) => void;
}

function Field({ field, value, disabled, onChange }: FieldProps) {
  const inputClasses =
    "w-full rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm disabled:bg-slate-50 focus:border-red-600 focus:ring-1 focus:ring-red-600 outline-none";
  return (
    <div>
      <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
        {field.label}
      </label>
      {field.type === "select" ? (
        field.searchable ? (
          <SearchableSelect
            disabled={disabled}
            value={value !== undefined && value !== null ? String(value) : ""}
            onChange={(e) => onChange(e.target.value)}
            className={inputClasses}
            options={field.options || []}
            placeholder="Select..."
          />
        ) : (
          <select
            disabled={disabled}
            value={value !== undefined && value !== null ? String(value) : ""}
            onChange={(e) => onChange(e.target.value)}
            className={inputClasses}
          >
            <option value="">Select...</option>
            {field.options?.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        )
      ) : (
        <input
          type={field.type}
          placeholder={field.placeholder}
          disabled={disabled || field.key === "lineTotal"}
          value={value ?? ""}
          onChange={(e) =>
            onChange(
              field.type === "number"
                ? e.target.value === ""
                  ? 0
                  : Number(e.target.value)
                : e.target.value
            )
          }
          className={inputClasses}
        />
      )}
    </div>
  );
}
