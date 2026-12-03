"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Plus, Save, Trash2, Undo2, CalendarClock, Loader2, AlertCircle, Award } from "lucide-react";
import SearchableSelect from "@/components/ui/SearchableSelect";
import { getLoyaltyProfileByCustomerId } from "@/services/sales-crm/loyalty-service";
import type { LoyaltyProfileRecord } from "@/types/sales-crm/loyalty";
import type {
  RestaurantOrderFormData,
  RestaurantOrderDetailFormData,
  RestaurantPaymentFormData,
  RestaurantFieldConfig,
} from "@/types/restaurant-pos/restaurant";
import {
  emptyRestaurantFormData,
  createRestaurantDetail,
  createRestaurantPayment,
  restaurantSelectOptions,
} from "@/services/restaurant-pos/restaurant-service";
import { fetchBusinessPartnerOptions } from "@/services/inventory/business-partner-service";
import { fetchWarehouseOptions } from "@/services/inventory/warehouse-service";
import { fetchRestaurantTables } from "@/services/restaurant-pos/restaurant-table-service";
import { fetchEmployeeOptions } from "@/services/hr/employee-service";
import { extractProductPrice } from "@/services/inventory/product-service";
import { calculateLineVat } from "@/utils/vat-calculator";
import { api } from "@/utils/api.service";

export type ManageMode = "create" | "edit" | "view";

export interface OrdersFormProps {
  mode?: ManageMode;
  id?: string | number | null;
}

const statusOptions = [
  { value: "NEW", label: "New" },
  { value: "KOT_SENT", label: "KOT Sent" },
  { value: "SERVED", label: "Served" },
  { value: "BILLED", label: "Billed" },
  { value: "PAID", label: "Paid" },
  { value: "CANCELLED", label: "Cancelled" },
];

const paymentModeOptions = [
  { value: "CASH", label: "Cash" },
  { value: "CARD", label: "Card" },
  { value: "MFS", label: "MFS (bKash/Nagad)" },
  { value: "ADVANCE_RECEIPT", label: "Advance Receipt / Deposit" },
  { value: "DUE", label: "Due / Credit" },
  { value: "LOYALTY_POINTS", label: "Loyalty Points" },
];

export default function OrdersForm({ mode: propMode, id: propId }: OrdersFormProps = {}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const mode = (propMode ?? searchParams.get("mode") ?? "create") as ManageMode;
  const id = propId ?? searchParams.get("id");

  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";

  const [formData, setFormData] = useState<RestaurantOrderFormData>(emptyRestaurantFormData("SALES"));
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>("");

  const [customerOptions, setCustomerOptions] = useState<{ value: string; label: string }[]>([]);
  const [customerLoyalty, setCustomerLoyalty] = useState<LoyaltyProfileRecord | null>(null);
  const [warehouseOptions, setWarehouseOptions] = useState<{ value: string; label: string }[]>([]);
  const [tableOptions, setTableOptions] = useState<{ value: string; label: string }[]>([]);
  const [waiterOptions, setWaiterOptions] = useState<{ value: string; label: string }[]>([]);
  const [rawProducts, setRawProducts] = useState<any[]>([]);

  // 1. Load dynamic options on mount
  useEffect(() => {
    let cancelled = false;

    const loadOptions = async () => {
      try {
        const [custs, whs, emps, tbls, prodsRes] = await Promise.all([
          fetchBusinessPartnerOptions("CUSTOMER").catch(() => []),
          fetchWarehouseOptions().catch(() => []),
          fetchEmployeeOptions().catch(() => []),
          fetchRestaurantTables().catch(() => []),
          api.get("/api/v1/inventory/products").catch(() => ({ success: false, data: [] })),
        ]);

        if (cancelled) return;

        const walkInOption = { value: "", label: "Walk-in Customer (Default)" };
        if (Array.isArray(custs) && custs.length > 0) {
          setCustomerOptions([walkInOption, ...custs.map((c) => ({ value: String(c.value), label: c.label }))]);
        } else {
          setCustomerOptions([walkInOption, ...restaurantSelectOptions.customers]);
        }

        if (Array.isArray(whs) && whs.length > 0) {
          setWarehouseOptions(whs.map((w) => ({ value: String(w.value), label: w.label })));
        } else {
          setWarehouseOptions(restaurantSelectOptions.warehouses);
        }

        if (Array.isArray(emps) && emps.length > 0) {
          setWaiterOptions(emps.map((e) => ({ value: String(e.value), label: e.label })));
        } else {
          setWaiterOptions(restaurantSelectOptions.waiters);
        }

        if (Array.isArray(tbls) && tbls.length > 0) {
          setTableOptions(
            tbls.map((t) => ({
              value: t.tableNumber,
              label: `${t.tableNumber}${t.name ? ` (${t.name})` : ""} - ${t.section || "Dining"}`,
            }))
          );
        } else {
          setTableOptions(restaurantSelectOptions.tables);
        }

        if (prodsRes.success && Array.isArray(prodsRes.data)) {
          setRawProducts(prodsRes.data);
        }
      } catch (err) {
        console.error("Failed to load select options", err);
      }
    };

    void loadOptions();
    return () => {
      cancelled = true;
    };
  }, []);

  // 2. Load order from DB if edit/view mode
  useEffect(() => {
    if (mode === "create" || !id) {
      setFormData(emptyRestaurantFormData("SALES"));
      return;
    }

    let cancelled = false;

    const fetchOrder = async () => {
      setLoading(true);
      setError("");
      try {
        const res = await api.get(`/api/v1/pos/restaurant/orders/${id}`);
        if (cancelled) return;

        if (res.success && res.data) {
          const d = res.data;
          const dateStr = d.orderDate
            ? String(d.orderDate).split("T")[0]
            : new Date().toISOString().split("T")[0];
          const eventDateStr = d.eventDateTime ? String(d.eventDateTime).slice(0, 16) : "";

          setFormData({
            id: d.id,
            orderNo: d.orderNo || `ORD-${d.id}`,
            orderDate: dateStr,
            orderType: d.orderType || "DINE_IN",
            status: d.status || "NEW",
            type: d.type || "SALES",
            customer: d.customerId ? String(d.customerId) : d.customer?.id ? String(d.customer.id) : "",
            walkInCustomerName: d.walkInCustomerName || "",
            walkInCustomerPhone: d.walkInCustomerPhone || "",
            warehouse: d.warehouseId ? String(d.warehouseId) : d.warehouse?.id ? String(d.warehouse.id) : "",
            tableNumber: d.tableNumber || "",
            waiterId: d.waiterId ? String(d.waiterId) : "",
            waiterName: d.waiterName || "",
            eventDateTime: eventDateStr,
            subTotal: Number(d.subTotal || 0),
            vatTotal: Number(d.vatTotal || 0),
            totalAmount: Number(d.totalAmount || 0),
            details:
              Array.isArray(d.details) && d.details.length > 0
                ? d.details.map((item: any, idx: number) => ({
                    id: item.id || idx + 1,
                    productId: item.productId,
                    product: String(item.productId || item.product?.id || item.product || ""),
                    quantity: Number(item.quantity || 1),
                    unitPrice: Number(item.unitPrice || 0),
                    vatRate: Number(item.vatRate || 0),
                    isVatInclusive: Boolean(item.isVatInclusive),
                    vatTotal: Number(item.vatTotal || 0),
                    lineTotal: Number(
                      item.lineTotal || Number(item.quantity || 1) * Number(item.unitPrice || 0)
                    ),
                    status: item.status || "PENDING",
                    productName: item.productName || item.product?.name,
                  }))
                : [createRestaurantDetail(1)],
            payments:
              Array.isArray(d.payments) && d.payments.length > 0
                ? d.payments.map((p: any, idx: number) => ({
                    id: p.id || idx + 1,
                    paymentMode: p.paymentMode || "CASH",
                    amount: Number(p.amount || 0),
                    referenceNumber: p.referenceNumber || "",
                  }))
                : d.status === "PAID" && Number(d.totalAmount || 0) > 0
                ? [
                    {
                      id: 1,
                      paymentMode: "CASH",
                      amount: Number(d.totalAmount),
                      referenceNumber: "SETTLED",
                    },
                  ]
                : [createRestaurantPayment(1)],
          });
        } else {
          setError(res.message || "Failed to load order from database.");
        }
      } catch (err: any) {
        console.error("Failed to fetch order", err);
        if (!cancelled) {
          setError(err.message || "Failed to fetch restaurant order.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void fetchOrder();
    return () => {
      cancelled = true;
    };
  }, [id, mode]);

  useEffect(() => {
    const custVal = formData.customer ? String(formData.customer).trim() : "";
    let cancelled = false;
    if (!custVal || isNaN(Number(custVal))) {
      void Promise.resolve().then(() => {
        if (!cancelled) setCustomerLoyalty(null);
      });
      return () => {
        cancelled = true;
      };
    }
    void getLoyaltyProfileByCustomerId(Number(custVal)).then((profile) => {
      if (!cancelled) {
        setCustomerLoyalty(profile);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [formData.customer]);

  // Transform rawProducts to select options
  const productOptions = useMemo(() => {
    return rawProducts.map((p: any) => {
      const price = extractProductPrice(p);
      return {
        value: String(p.id),
        label: `${p.name} (৳${price})`,
        price,
        name: p.name,
      };
    });
  }, [rawProducts]);

  // Ensure current order values are present in options lists
  const currentCustomerOptions = useMemo(() => {
    const list = [...customerOptions];
    if (
      formData.customer &&
      String(formData.customer).trim() !== "" &&
      !list.some((c) => String(c.value) === String(formData.customer))
    ) {
      list.push({
        value: String(formData.customer),
        label: `Customer #${formData.customer}`,
      });
    }
    return list;
  }, [customerOptions, formData.customer]);

  const currentWarehouseOptions = useMemo(() => {
    const list = [...warehouseOptions];
    if (formData.warehouse && !list.some((w) => String(w.value) === String(formData.warehouse))) {
      list.unshift({
        value: String(formData.warehouse),
        label: `Warehouse #${formData.warehouse}`,
      });
    }
    return list;
  }, [warehouseOptions, formData.warehouse]);

  const currentTableOptions = useMemo(() => {
    const list = [...tableOptions];
    if (formData.tableNumber && !list.some((t) => t.value === formData.tableNumber)) {
      list.unshift({
        value: formData.tableNumber,
        label: `Table ${formData.tableNumber}`,
      });
    }
    return list;
  }, [tableOptions, formData.tableNumber]);

  const currentWaiterOptions = useMemo(() => {
    const list = [...waiterOptions];
    if (formData.waiterId && !list.some((w) => String(w.value) === String(formData.waiterId))) {
      list.unshift({
        value: String(formData.waiterId),
        label: formData.waiterName || `Waiter #${formData.waiterId}`,
      });
    }
    return list;
  }, [waiterOptions, formData.waiterId, formData.waiterName]);

  const currentProductOptions = useMemo(() => {
    const list = [...productOptions];
    formData.details.forEach((d) => {
      if (d.product && !list.some((p) => String(p.value) === String(d.product))) {
        list.unshift({
          value: String(d.product),
          label: (d as any).productName || `Item #${d.product}`,
          price: d.unitPrice || 0,
          name: (d as any).productName || `Item #${d.product}`,
        });
      }
    });
    return list;
  }, [productOptions, formData.details]);

  const headerFields: RestaurantFieldConfig[] = useMemo(
    () => [
      { key: "orderNo", label: "Order No", type: "text" },
      { key: "orderDate", label: "Order Date", type: "date" },
      { key: "orderType", label: "Order Type", type: "select", options: restaurantSelectOptions.orderTypes },
      { key: "status", label: "Status", type: "select", options: statusOptions },
      { key: "customer", label: "Customer", type: "select", searchable: true, options: currentCustomerOptions },
      { key: "walkInCustomerName", label: "Walk-in Customer Name", type: "text", placeholder: "Name (for walk-in advance)" },
      { key: "walkInCustomerPhone", label: "Customer Mobile No.", type: "text", placeholder: "Mobile number" },
      { key: "warehouse", label: "Kitchen/Warehouse", type: "select", searchable: true, options: currentWarehouseOptions },
      { key: "tableNumber", label: "Table Number", type: "select", searchable: true, options: currentTableOptions },
      { key: "waiterId", label: "Waiter", type: "select", searchable: true, options: currentWaiterOptions },
    ],
    [currentCustomerOptions, currentWarehouseOptions, currentTableOptions, currentWaiterOptions]
  );

  const preOrderField: RestaurantFieldConfig = {
    key: "eventDateTime",
    label: "Event Date & Time",
    type: "datetime-local",
    colSpan: "full",
  };

  const lineFields: RestaurantFieldConfig[] = useMemo(
    () => [
      { key: "product", label: "Menu Item", type: "select", searchable: true, options: currentProductOptions },
      { key: "quantity", label: "Quantity", type: "number" },
      { key: "unitPrice", label: "Unit Price (৳)", type: "number" },
      { key: "vatRate", label: "VAT (%)", type: "number" },
      { key: "lineTotal", label: "Line Total (৳)", type: "number" },
    ],
    [currentProductOptions]
  );

  const paymentFields: RestaurantFieldConfig[] = useMemo(
    () => [
      { key: "paymentMode", label: "Payment Mode", type: "select", options: paymentModeOptions },
      { key: "amount", label: "Amount (৳)", type: "number" },
      { key: "referenceNumber", label: "Ref / Receipt No (Card/MFS/Advance)", type: "text" },
    ],
    []
  );

  const pageTitle = useMemo(() => {
    if (isViewMode) return "View Restaurant Order";
    if (isEditMode) return "Edit Restaurant Order";
    return "Create New Restaurant Order";
  }, [isEditMode, isViewMode]);

  const updateForm = <K extends keyof RestaurantOrderFormData>(
    key: K,
    value: RestaurantOrderFormData[K]
  ) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const updateDetail = <K extends keyof RestaurantOrderDetailFormData>(
    detailId: number,
    key: K,
    value: RestaurantOrderDetailFormData[K]
  ) => {
    setFormData((prev) => {
      const details = prev.details.map((detail) => {
        if (detail.id !== detailId) return detail;
        const updated = { ...detail, [key]: value };

        if (key === "product") {
          const foundProd = rawProducts.find(
            (p) => String(p.id) === String(value) || p.name === value
          );
          if (foundProd) {
            const price = extractProductPrice(foundProd);
            updated.unitPrice = price;
            const retailPriceObj = Array.isArray((foundProd as any).prices)
              ? (foundProd as any).prices.find((pr: any) => String(pr?.priceType).toUpperCase() === "RETAIL") || (foundProd as any).prices[0]
              : null;
            updated.vatRate = (foundProd as any).vatRate != null ? Number((foundProd as any).vatRate) : 0;
            updated.isVatInclusive = retailPriceObj?.isVatInclusive != null
              ? Boolean(retailPriceObj.isVatInclusive)
              : Boolean((foundProd as any).isVatInclusive);
            (updated as any).productName = foundProd.name;
          }
        }

        if (key === "quantity" || key === "unitPrice" || key === "product" || key === "vatRate" || key === "isVatInclusive") {
          const qty = Number(updated.quantity ?? 1);
          const price = Number(updated.unitPrice ?? 0);
          const rate = Number(updated.vatRate ?? 0);
          const inclusive = Boolean(updated.isVatInclusive);
          const vatRes = calculateLineVat(qty, price, 0, rate, inclusive);
          updated.vatTotal = vatRes.vatTotal;
          updated.lineTotal = vatRes.lineTotal;
        }

        return updated;
      });

      let subTotal = 0;
      let vatTotal = 0;
      let totalAmount = 0;
      for (const d of details) {
        const qty = Number(d.quantity ?? 0);
        const price = Number(d.unitPrice ?? 0);
        const rate = Number(d.vatRate ?? 0);
        const inclusive = Boolean(d.isVatInclusive);
        const vatRes = calculateLineVat(qty, price, 0, rate, inclusive);
        subTotal += vatRes.baseAmount;
        vatTotal += vatRes.vatTotal;
        totalAmount += vatRes.lineTotal;
      }
      return {
        ...prev,
        details,
        subTotal: Number(subTotal.toFixed(2)),
        vatTotal: Number(vatTotal.toFixed(2)),
        totalAmount: Number(totalAmount.toFixed(2)),
      };
    });
  };

  const updatePayment = <K extends keyof RestaurantPaymentFormData>(
    paymentId: number,
    key: K,
    value: RestaurantPaymentFormData[K]
  ) => {
    setFormData((prev) => {
      const payments = prev.payments.map((payment) => {
        if (payment.id !== paymentId) return payment;
        const updated = { ...payment, [key]: value };
        if (key === "paymentMode" && value === "LOYALTY_POINTS") {
          const availPts = Number(customerLoyalty?.currentPointsBalance ?? 0);
          const suggested = Math.min(availPts, Number(prev.totalAmount || 0));
          if (Number(updated.amount || 0) <= 0 && suggested > 0) {
            updated.amount = suggested;
          }
          if (!updated.referenceNumber) {
            updated.referenceNumber = "LOYALTY-REDEEM";
          }
        }
        return updated;
      });
      return { ...prev, payments };
    });
  };

  const addDetail = () => {
    setFormData((prev) => ({
      ...prev,
      details: [...prev.details, createRestaurantDetail(Date.now() + Math.random())],
    }));
  };

  const removeDetail = (detailId: number) => {
    setFormData((prev) => {
      const details = prev.details.filter((d) => d.id !== detailId);
      const totalAmount = Number(
        details.reduce((sum, d) => sum + Number(d.lineTotal ?? 0), 0).toFixed(2)
      );
      return { ...prev, details, totalAmount };
    });
  };

  const addPayment = () => {
    setFormData((prev) => ({
      ...prev,
      payments: [...prev.payments, createRestaurantPayment(Date.now() + Math.random())],
    }));
  };

  const removePayment = (paymentId: number) => {
    setFormData((prev) => ({
      ...prev,
      payments: prev.payments.filter((p) => p.id !== paymentId),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isViewMode) {
      router.back();
      return;
    }

    try {
      setSaving(true);
      setError("");

      const custId = formData.customer && !isNaN(Number(formData.customer)) ? Number(formData.customer) : null;
      const whId = formData.warehouse && !isNaN(Number(formData.warehouse)) ? Number(formData.warehouse) : null;
      const wId = formData.waiterId && !isNaN(Number(formData.waiterId)) ? Number(formData.waiterId) : null;

      const loyaltyPaid = formData.payments
        .filter((p) => p.paymentMode === "LOYALTY_POINTS")
        .reduce((sum, p) => sum + Number(p.amount || 0), 0);

      if (loyaltyPaid > 0) {
        if (!custId) {
          setError("Please select a registered customer to redeem Loyalty Points.");
          setSaving(false);
          return;
        }
        const availPts = Number(customerLoyalty?.currentPointsBalance ?? 0);
        if (loyaltyPaid > availPts) {
          setError(`Insufficient loyalty points! Available: ${availPts} pts, Redeeming: ${loyaltyPaid} pts.`);
          setSaving(false);
          return;
        }
      }

      const payload = {
        id: formData.id || (isEditMode && id ? Number(id) : undefined),
        orderNo: formData.orderNo || `ORD-${Date.now()}`,
        orderDate: formData.orderDate ? `${formData.orderDate}T12:00:00` : new Date().toISOString(),
        orderType: formData.orderType || "DINE_IN",
        type: formData.type || "SALES",
        status: formData.status || "NEW",
        tableNumber: formData.tableNumber || "",
        customerId: custId,
        customer: custId ? { id: custId } : null,
        walkInCustomerName: formData.walkInCustomerName || null,
        walkInCustomerPhone: formData.walkInCustomerPhone || null,
        warehouseId: whId,
        warehouse: whId ? { id: whId } : null,
        waiterId: wId,
        eventDateTime: formData.eventDateTime || null,
        subTotal: Number(formData.subTotal || 0),
        vatTotal: Number(formData.vatTotal || 0),
        totalAmount: Number(formData.totalAmount || 0),
        details: formData.details
          .filter((d) => Boolean(d.product))
          .map((d) => {
            const pId = Number(d.product) || Number((d as any).productId) || 1;
            return {
              id:
                isEditMode && typeof d.id === "number" && d.id < 1000000000
                  ? d.id
                  : undefined,
              productId: pId,
              product: { id: pId },
              quantity: Number(d.quantity || 1),
              unitPrice: Number(d.unitPrice || 0),
              vatRate: Number(d.vatRate || 0),
              isVatInclusive: Boolean(d.isVatInclusive),
              vatTotal: Number(d.vatTotal || 0),
              lineTotal: Number(d.lineTotal || 0),
              status: (d as any).status || "PENDING",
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
        router.push("/restaurant-pos/orders");
      } else {
        setError(res.message || "Failed to save order.");
      }
    } catch (err: any) {
      console.error("Save error:", err);
      setError(err.message || "Failed to save restaurant order.");
    } finally {
      setSaving(false);
    }
  };

  const totalPayment = Number(
    formData.payments.reduce((sum, p) => sum + Number(p.amount ?? 0), 0).toFixed(2)
  );

  const currentHeaderFields =
    formData.orderType === "PRE_ORDER" ? [...headerFields, preOrderField] : headerFields;

  if (loading) {
    return (
      <div className="flex h-96 flex-col items-center justify-center gap-3 font-sans text-slate-500">
        <Loader2 size={32} className="animate-spin text-accent-blue" />
        <span className="text-sm font-semibold">Loading order data from database...</span>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="min-h-screen bg-white px-10 pb-36 font-sans">
      {/* Top Action Bar */}
      <div className="sticky left-0 right-0 top-0 z-10 mx-auto flex items-center justify-between bg-white py-10 border-b border-slate-100">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">{pageTitle}</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {formData.orderNo ? `Order #${formData.orderNo}` : "Create a new restaurant dining or takeaway order"}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold uppercase text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <Undo2 size={16} /> Back
          </button>
          {!isViewMode && (
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 rounded-xl bg-accent-blue px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-blue-700 shadow-sm transition-all disabled:opacity-50"
            >
              {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
              {saving ? "Saving..." : "Save Order"}
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="mt-6 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs font-semibold text-rose-700">
          <AlertCircle size={16} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Form Content */}
      <div className="mt-8 mx-auto grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <FormSection
            title="Order Header"
            fields={currentHeaderFields}
            formData={formData}
            disabled={isViewMode}
            onChange={updateForm}
          />

          <ListSection
            title="Menu Items"
            fields={lineFields}
            data={formData.details}
            disabled={isViewMode}
            onAdd={addDetail}
            onRemove={removeDetail}
            onChange={updateDetail}
          />

          <ListSection
            title="Payments"
            fields={paymentFields}
            data={formData.payments}
            disabled={isViewMode}
            onAdd={addPayment}
            onRemove={removePayment}
            onChange={updatePayment}
          />
        </div>

        {/* Sidebar Summary */}
        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm sticky top-36">
            <h3 className="mb-6 text-xs font-bold uppercase tracking-wider text-slate-500">Order Summary</h3>
            <div className="space-y-3 text-xs">
              <div className="flex justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                <span className="font-bold text-slate-600">Subtotal (Excl. VAT)</span>
                <span className="font-bold text-slate-800 text-sm">৳{formData.subTotal ?? (formData.totalAmount - (formData.vatTotal ?? 0)).toFixed(2)}</span>
              </div>
              <div className="flex justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                <span className="font-bold text-slate-600">Total VAT</span>
                <span className="font-bold text-slate-800 text-sm">৳{formData.vatTotal ?? 0}</span>
              </div>
              <div className="flex justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                <span className="font-bold text-slate-600">Total Bill Amount</span>
                <span className="font-black text-slate-900 text-base">৳{formData.totalAmount}</span>
              </div>
              <div className="flex justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                <span className="font-bold text-slate-600">Total Paid</span>
                <span className="font-black text-emerald-600 text-base">৳{totalPayment}</span>
              </div>
              <div className="flex justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                <span className="font-bold text-slate-600">Due / Balance</span>
                <span className="font-black text-rose-600 text-base">
                  ৳{Math.max(0, Number((formData.totalAmount - totalPayment).toFixed(2)))}
                </span>
              </div>
            </div>

            {formData.customer && !isNaN(Number(formData.customer)) && (
              <div className="mt-5 p-4 border border-amber-200/80 bg-amber-50/70 rounded-2xl space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-amber-800">
                    <Award size={15} className="text-amber-600" />
                    Loyalty Status
                  </span>
                  <span className="rounded-full bg-amber-200/80 px-2.5 py-0.5 text-[10px] font-black uppercase text-amber-900">
                    {customerLoyalty?.loyaltyTier || "BRONZE"}
                  </span>
                </div>
                <div className="flex justify-between text-amber-900">
                  <span className="font-medium">Available Balance:</span>
                  <span className="font-black">{customerLoyalty?.currentPointsBalance ?? 0} pts</span>
                </div>
                <div className="flex justify-between text-emerald-700">
                  <span className="font-medium">Points to Earn (on Paid):</span>
                  <span className="font-black">
                    +
                    {Math.floor(
                      Math.max(
                        0,
                        Number(formData.totalAmount || 0) -
                          formData.payments
                            .filter((p) => p.paymentMode === "LOYALTY_POINTS")
                            .reduce((s, p) => s + Number(p.amount || 0), 0)
                      ) / 10
                    )}{" "}
                    pts
                  </span>
                </div>
              </div>
            )}

            {formData.orderType === "PRE_ORDER" && formData.eventDateTime && (
              <div className="mt-6 p-4 border border-blue-100 bg-blue-50/50 rounded-2xl flex items-start gap-3">
                <CalendarClock className="text-accent-blue mt-0.5 shrink-0" size={18} />
                <div>
                  <p className="font-bold text-xs uppercase tracking-wider text-accent-blue mb-0.5">Pre-Order Event</p>
                  <p className="text-xs font-semibold text-slate-700">
                    {new Date(formData.eventDateTime).toLocaleString()}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </form>
  );
}

function FormSection({ title, fields, formData, disabled, onChange }: any) {
  return (
    <div className="rounded-3xl border border-slate-200/80 bg-white p-8 shadow-sm">
      <h3 className="mb-6 text-sm font-bold uppercase tracking-tight text-slate-800">{title}</h3>
      <div className="grid grid-cols-2 gap-6">
        {fields.map((field: any) => (
          <div key={field.key} className={field.colSpan === "full" ? "col-span-2" : ""}>
            <Field
              field={field}
              value={formData[field.key]}
              disabled={disabled}
              onChange={(v: any) => onChange(field.key, v)}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

function ListSection({ title, fields, data, disabled, onAdd, onRemove, onChange }: any) {
  return (
    <div className="rounded-3xl border border-slate-200/80 bg-white p-8 shadow-sm">
      <div className="mb-6 flex justify-between items-center">
        <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">{title}</h3>
        {!disabled && (
          <button
            type="button"
            onClick={onAdd}
            className="flex items-center gap-1.5 rounded-xl bg-accent-blue px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-blue-700 shadow-sm transition-all"
          >
            <Plus size={14} /> Add Line
          </button>
        )}
      </div>
      <div className="space-y-4">
        {data.map((item: any, idx: number) => (
          <div key={item.id} className="p-5 bg-slate-50/80 rounded-2xl border border-slate-200/60 shadow-xs">
            <div className="flex justify-between items-center mb-4 text-xs font-bold uppercase text-slate-500">
              <span>Item #{idx + 1}</span>
              {!disabled && data.length > 1 && (
                <button
                  type="button"
                  onClick={() => onRemove(item.id)}
                  title="Remove line"
                  className="rounded-lg p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                >
                  <Trash2 size={15} />
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {fields.map((f: any) => (
                <Field
                  key={f.key}
                  field={f}
                  value={item[f.key]}
                  disabled={disabled}
                  onChange={(v: any) => onChange(item.id, f.key, v)}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Field({ field, value, disabled, onChange }: any) {
  const inputClasses =
    "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 disabled:bg-slate-100 disabled:text-slate-500 focus:border-accent-blue focus:ring-1 focus:ring-accent-blue outline-none transition-all";

  return (
    <div>
      <label className="block mb-1 text-[11px] font-bold uppercase tracking-wider text-slate-500">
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
            {field.options?.map((o: any) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        )
      ) : (
        <input
          type={field.type}
          disabled={disabled || field.key === "lineTotal"}
          value={value ?? ""}
          onChange={(e) =>
            onChange(field.type === "number" ? (e.target.value === "" ? "" : Number(e.target.value)) : e.target.value)
          }
          className={inputClasses}
        />
      )}
    </div>
  );
}
