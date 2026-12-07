"use client";

import React, { useEffect, useState, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Plus, Minus, Send, Trash2, CreditCard, User, Users, Award } from "lucide-react";
import { restaurantSelectOptions, emptyRestaurantFormData } from "@/services/restaurant-pos/restaurant-service";
import { extractProductPrice } from "@/services/inventory/product-service";
import { fetchEmployeeOptions } from "@/services/hr/employee-service";
import { fetchBusinessPartnerOptions } from "@/services/inventory/business-partner-service";
import { fetchPaymentReceipts } from "@/services/finance/payment-receipt-service";
import { getLoyaltyProfileByCustomerId } from "@/services/sales-crm/loyalty-service";
import { fetchRestaurantSessionStatus } from "@/services/restaurant-pos/restaurant-session-service";
import RestaurantShiftDayBar from "@/components/restaurant-pos/RestaurantShiftDayBar";
import type { LoyaltyProfileRecord } from "@/types/sales-crm/loyalty";
import type { RestaurantOrderFormData } from "@/types/restaurant-pos/restaurant";
import type { RestaurantPosSessionStatus } from "@/types/restaurant-pos/restaurant-session";
import type { HrSelectOption } from "@/types/hr/hr";
import { calculateLineVat } from "@/utils/vat-calculator";
import { api } from "@/utils/api.service";

function TerminalContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tableId = searchParams.get("table");
  const orderId = searchParams.get("orderId");

  const [order, setOrder] = useState<RestaurantOrderFormData | null>(null);
  const [activeCategory, setActiveCategory] = useState<string>("All");
  const [showSettlement, setShowSettlement] = useState(false);
  const [settlementMode, setSettlementMode] = useState<"ADVANCE" | "SETTLE">("SETTLE");
  const [paymentMode, setPaymentMode] = useState<string>("CASH");
  const [referenceNumber, setReferenceNumber] = useState<string>("");
  const [tenderedAmount, setTenderedAmount] = useState<string>("");

  const [products, setProducts] = useState<any[]>([]);
  const [waiters, setWaiters] = useState<HrSelectOption[]>([]);
  const [customers, setCustomers] = useState<{ value: string; label: string }[]>([]);
  const [customerLoyalty, setCustomerLoyalty] = useState<LoyaltyProfileRecord | null>(null);
  const [advanceReceipts, setAdvanceReceipts] = useState<any[]>([]);
  const [sessionStatus, setSessionStatus] = useState<RestaurantPosSessionStatus | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const initData = async () => {
      try {
        const prodRes = await api.get("/api/v1/inventory/products");
        if (prodRes.success) {
          const rawProds = Array.isArray(prodRes.data) ? prodRes.data : [];
          const normalized = rawProds.map((p: any) => ({
            ...p,
            price: extractProductPrice(p)
          }));
          setProducts(normalized);
        }

        try {
          const waiterList = await fetchEmployeeOptions();
          setWaiters(waiterList);
        } catch (e) {
          console.error("Failed to load waiters", e);
        }

        try {
          const custList = await fetchBusinessPartnerOptions("CUSTOMER");
          if (Array.isArray(custList)) {
            setCustomers(custList.map((c) => ({ value: String(c.value), label: c.label })));
          }
        } catch (e) {
          console.error("Failed to load customers", e);
        }

        try {
          const recResult = await fetchPaymentReceipts({ limit: 500 });
          if (Array.isArray(recResult.data)) {
            setAdvanceReceipts(recResult.data);
          }
        } catch (e) {
          console.error("Failed to load advance receipts", e);
        }

        try {
          const whIdForSession = searchParams.get("warehouseId") || (typeof window !== "undefined" ? localStorage.getItem("restaurant_pos_outlet") : null);
          const sess = await fetchRestaurantSessionStatus(whIdForSession);
          setSessionStatus(sess);
        } catch (e) {
          console.error("Failed to load restaurant session status", e);
        }

        if (orderId) {
          const ordRes = await api.get(`/api/v1/pos/restaurant/orders/${orderId}`);
          if (ordRes.success && ordRes.data) {
            setOrder(ordRes.data);
          } else {
            router.push("/restaurant-pos/tables");
          }
        } else if (tableId) {
          const whId = searchParams.get("warehouseId");
          let loadedExisting = false;
          try {
            const ordsRes = await api.get(`/api/v1/pos/restaurant/orders${whId ? `?warehouseId=${whId}` : ""}`);
            if (ordsRes.success && Array.isArray(ordsRes.data)) {
              const active = ordsRes.data.find(
                (o: any) => o.tableNumber === tableId && ["NEW", "KOT_SENT", "SERVED"].includes(o.status)
              );
              if (active) {
                setOrder(active);
                loadedExisting = true;
              }
            }
          } catch (ignored) {}

          if (!loadedExisting) {
            const newOrder = emptyRestaurantFormData();
            newOrder.tableNumber = tableId;
            if (whId) {
              newOrder.warehouse = whId;
            }
            newOrder.details = [];
            setOrder(newOrder);
          }
          const whId = searchParams.get("warehouseId");
          let loadedExisting = false;
          try {
            const ordsRes = await api.get(`/api/v1/pos/restaurant/orders${whId ? `?warehouseId=${whId}` : ""}`);
            if (ordsRes.success && Array.isArray(ordsRes.data)) {
              const active = ordsRes.data.find(
                (o: any) => o.tableNumber === tableId && ["NEW", "KOT_SENT", "SERVED"].includes(o.status)
              );
              if (active) {
                setOrder(active);
                loadedExisting = true;
              }
            }
          } catch (ignored) {}

          if (!loadedExisting) {
            const newOrder = emptyRestaurantFormData();
            newOrder.tableNumber = tableId;
            if (whId) {
              newOrder.warehouse = whId;
            }
            newOrder.details = [];
            setOrder(newOrder);
          }
        } else {
          const whId = searchParams.get("warehouseId");
          router.push(whId ? `/restaurant-pos/tables?warehouseId=${encodeURIComponent(String(whId))}` : "/restaurant-pos/tables");
          const whId = searchParams.get("warehouseId");
          router.push(whId ? `/restaurant-pos/tables?warehouseId=${encodeURIComponent(String(whId))}` : "/restaurant-pos/tables");
        }
      } catch (error) {
        console.error(error);
      }
    };
    initData();
  }, [tableId, orderId, searchParams, router]);

  const currentCustomerId = useMemo(() => {
    if (!order) return null;
    const raw = (order as unknown as Record<string, unknown>).customerId || order.customer;
    if (!raw || isNaN(Number(raw))) return null;
    return Number(raw);
  }, [order]);

  useEffect(() => {
    let cancelled = false;
    if (!currentCustomerId) {
      void Promise.resolve().then(() => {
        if (!cancelled) setCustomerLoyalty(null);
      });
      return () => {
        cancelled = true;
      };
    }
    void getLoyaltyProfileByCustomerId(currentCustomerId).then((profile) => {
      if (!cancelled) {
        setCustomerLoyalty(profile);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [currentCustomerId]);

  const categories = useMemo(() => {
    const cats = new Set(products.map((p: any) => p.category?.name || "Uncategorized"));
    return ["All", ...Array.from(cats)];
  }, [products]);

  const filteredProducts = useMemo(() => {
    if (activeCategory === "All") return products;
    return products.filter((p: any) => (p.category?.name || "Uncategorized") === activeCategory);
  }, [products, activeCategory]);

  const handleAddItem = (product: any) => {
    if (!order) return;
    const price = extractProductPrice(product);
    const rawProd = product as any;
    const retailPriceObj = Array.isArray(rawProd.prices)
      ? rawProd.prices.find((pr: any) => String(pr?.priceType).toUpperCase() === "RETAIL") || rawProd.prices[0]
      : null;
    const vatRate = rawProd.vatRate != null ? Number(rawProd.vatRate) : 0;
    const isVatInclusive = retailPriceObj?.isVatInclusive != null
      ? Boolean(retailPriceObj.isVatInclusive)
      : Boolean(rawProd.isVatInclusive);

    setOrder(prev => {
      if (!prev) return prev;
      const prodId = product.id;
      const existingLineIndex = prev.details.findIndex(
        d => ((d as any).productId === prodId || (d as any).product === prodId || (d as any).product === product.name)
      );
      const prodId = product.id;
      const existingLineIndex = prev.details.findIndex(
        d => ((d as any).productId === prodId || (d as any).product === prodId || (d as any).product === product.name)
      );
      const newDetails = [...prev.details];
      
      if (existingLineIndex >= 0) {
        const line = { ...newDetails[existingLineIndex] };
        line.quantity = (line.quantity || 0) + 1;
        const uPrice = line.unitPrice ?? price;
        line.unitPrice = uPrice;
        if (line.vatRate === undefined) line.vatRate = vatRate;
        if (line.isVatInclusive === undefined) line.isVatInclusive = isVatInclusive;
        const vatRes = calculateLineVat(line.quantity, uPrice, 0, Number(line.vatRate || 0), Boolean(line.isVatInclusive));
        line.vatTotal = vatRes.vatTotal;
        line.lineTotal = vatRes.lineTotal;
        newDetails[existingLineIndex] = line;
      } else {
        const vatRes = calculateLineVat(1, price, 0, vatRate, isVatInclusive);
        newDetails.push({
          id: Date.now() + Math.random(),
          productId: prodId,
          product: product.name || String(prodId),
          productId: prodId,
          product: product.name || String(prodId),
          quantity: 1,
          unitPrice: price,
          vatRate,
          isVatInclusive,
          vatTotal: vatRes.vatTotal,
          lineTotal: vatRes.lineTotal,
          status: "PENDING"
        } as any);
      }

      let subTotal = 0;
      let vatTotal = 0;
      let total = 0;
      for (const d of newDetails) {
        const vatRes = calculateLineVat(Number(d.quantity || 0), Number(d.unitPrice || 0), 0, Number(d.vatRate || 0), Boolean(d.isVatInclusive));
        d.vatTotal = vatRes.vatTotal;
        d.lineTotal = vatRes.lineTotal;
        subTotal += vatRes.baseAmount;
        vatTotal += vatRes.vatTotal;
        total += vatRes.lineTotal;
      }
      return {
        ...prev,
        details: newDetails,
        subTotal: Number(subTotal.toFixed(2)),
        vatTotal: Number(vatTotal.toFixed(2)),
        totalAmount: Number(total.toFixed(2))
      };
    });
  };

  const handleUpdateQty = (detailId: number, delta: number) => {
    if (!order) return;
    setOrder(prev => {
      if (!prev) return prev;
      let newDetails = prev.details.map(d => {
        if (d.id === detailId) {
          const newQ = Math.max(0, (d.quantity || 0) + delta);
          const uPrice = d.unitPrice || 0;
          const vatRes = calculateLineVat(newQ, uPrice, 0, Number(d.vatRate || 0), Boolean(d.isVatInclusive));
          return { ...d, quantity: newQ, vatTotal: vatRes.vatTotal, lineTotal: vatRes.lineTotal };
        }
        return d;
      });
      newDetails = newDetails.filter(d => d.quantity > 0);
      
      let subTotal = 0;
      let vatTotal = 0;
      let total = 0;
      for (const d of newDetails) {
        const vatRes = calculateLineVat(Number(d.quantity || 0), Number(d.unitPrice || 0), 0, Number(d.vatRate || 0), Boolean(d.isVatInclusive));
        d.vatTotal = vatRes.vatTotal;
        d.lineTotal = vatRes.lineTotal;
        subTotal += vatRes.baseAmount;
        vatTotal += vatRes.vatTotal;
        total += vatRes.lineTotal;
      }
      return {
        ...prev,
        details: newDetails,
        subTotal: Number(subTotal.toFixed(2)),
        vatTotal: Number(vatTotal.toFixed(2)),
        totalAmount: Number(total.toFixed(2))
      };
    });
  };

  const prepareOrderPayload = (sourceOrder: RestaurantOrderFormData, defaultDetailStatus: string) => {
    const whId = searchParams.get("warehouseId") || sourceOrder.warehouse;
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, "0");
    const localDateTimeStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;

    const custId = sourceOrder.customer && !isNaN(Number(sourceOrder.customer)) ? Number(sourceOrder.customer) : null;
    return {
      id: sourceOrder.id || undefined,
      orderNo: sourceOrder.orderNo || `ORD-${Date.now()}`,
      orderDate: localDateTimeStr,
      tableNumber: sourceOrder.tableNumber || tableId || "",
      orderType: sourceOrder.orderType || "DINE_IN",
      type: sourceOrder.type || "SALES",
      status:
        defaultDetailStatus === "PENDING" && sourceOrder.status === "PAID"
          ? "NEW"
          : sourceOrder.status || "NEW",
      subTotal: sourceOrder.subTotal || 0,
      vatTotal: sourceOrder.vatTotal || 0,
      totalAmount: sourceOrder.totalAmount || 0,
      warehouseId: whId ? Number(whId) : null,
      warehouse: whId ? { id: Number(whId) } : null,
      customerId: custId,
      customer: custId ? { id: custId } : null,
      walkInCustomerName: sourceOrder.walkInCustomerName || null,
      walkInCustomerPhone: sourceOrder.walkInCustomerPhone || null,
      waiterId: sourceOrder.waiterId ? Number(sourceOrder.waiterId) : null,
      posDayId: sessionStatus?.activeDay?.id ?? null,
      businessDate: sessionStatus?.activeDay?.businessDate ?? null,
      shiftId: sessionStatus?.activeShift?.id ?? null,
      shiftNo: sessionStatus?.activeShift?.shiftNo ?? null,
      details: (sourceOrder.details || []).map(d => {
        const prodId = Number((d as any).productId || (typeof d.product === "number" ? d.product : undefined)) || 
          Number(products.find(p => p.name === d.product || p.id === (d as any).productId)?.id) || 1;
        return {
          id: typeof d.id === "number" && d.id < 1000000000 ? d.id : undefined,
          productId: prodId,
          product: { id: prodId },
          quantity: Number(d.quantity || 1),
          unitPrice: Number(d.unitPrice || 0),
          vatRate: Number(d.vatRate || 0),
          isVatInclusive: Boolean(d.isVatInclusive),
          vatTotal: Number(d.vatTotal || 0),
          lineTotal: Number(d.lineTotal || 0),
          status: (d as any).status || defaultDetailStatus
        };
      })
    };
  };

  const handleWaiterChange = async (waiterVal: string) => {
    const selectedW = waiters.find(w => w.value === waiterVal);
    const waiterName = selectedW ? selectedW.label : undefined;
    setOrder(prev => prev ? {
      ...prev,
      waiterId: waiterVal || undefined,
      waiterName: waiterName
    } : null);

    if (order?.id) {
      try {
        await api.patch(`/api/v1/pos/restaurant/orders/${order.id}/waiter`, {
          waiterId: waiterVal ? Number(waiterVal) : null
        });
      } catch (err) {
        console.error("Failed to update waiter on backend", err);
      }
    }
  };

  const handleCustomerChange = (custVal: string) => {
    const selectedC = customers.find(c => String(c.value) === String(custVal));
    const custName = selectedC ? selectedC.label : "Walk-in Customer";
    setOrder(prev => prev ? {
      ...prev,
      customer: custVal ? String(custVal) : "",
      customerId: custVal ? Number(custVal) : undefined,
      customerName: custName
    } : null);
  };

  const handleSendToKitchen = async () => {
    if (!order || submitting) return;
    if (!order || submitting) return;
    try {
      setSubmitting(true);
      setSubmitting(true);
      let currentOrder = order;
      const payload = prepareOrderPayload(order, "PENDING");
      const createRes = await api.post("/api/v1/pos/restaurant/orders", payload);
      if (createRes.success && createRes.data) {
        currentOrder = createRes.data;
        setOrder(currentOrder);
      } else {
        alert(createRes.message || "Failed to send order to kitchen");
        setSubmitting(false);
        return;
      const payload = prepareOrderPayload(order, "PENDING");
      const createRes = await api.post("/api/v1/pos/restaurant/orders", payload);
      if (createRes.success && createRes.data) {
        currentOrder = createRes.data;
        setOrder(currentOrder);
      } else {
        alert(createRes.message || "Failed to send order to kitchen");
        setSubmitting(false);
        return;
      }
      const unsentDetailIds = (currentOrder.details || [])
      const unsentDetailIds = (currentOrder.details || [])
        .filter(d => !d.status || d.status === "PENDING")
        .map(d => d.id)
        .filter(Boolean);
        .map(d => d.id)
        .filter(Boolean);
      if (unsentDetailIds.length > 0) {
        await api.post(`/api/v1/pos/restaurant/orders/${currentOrder.id}/kot`, unsentDetailIds);
      }
      const returnOutlet = searchParams.get("warehouseId") || order?.warehouse;
      const returnUrl = returnOutlet ? `/restaurant-pos/tables?warehouseId=${encodeURIComponent(String(returnOutlet))}` : "/restaurant-pos/tables";
      router.push(returnUrl);
      const returnOutlet = searchParams.get("warehouseId") || order?.warehouse;
      const returnUrl = returnOutlet ? `/restaurant-pos/tables?warehouseId=${encodeURIComponent(String(returnOutlet))}` : "/restaurant-pos/tables";
      router.push(returnUrl);
    } catch (error) {
      console.error(error);
      setSubmitting(false);
      setSubmitting(false);
    }
  };

  const alreadyPaidAmount = useMemo(() => {
    if (!order || !Array.isArray(order.payments)) return 0;
    return Number(
      order.payments.reduce((sum, p) => sum + Number(p.amount || 0), 0).toFixed(2),
    );
  }, [order]);

  const balanceDue = useMemo(() => {
    if (!order) return 0;
    return Math.max(0, Number(((order.totalAmount || 0) - alreadyPaidAmount).toFixed(2)));
  }, [order, alreadyPaidAmount]);

  const availableCustomerReceipts = useMemo(() => {
    if (!order) return [];
    const selectedCustId = order.customer ? String(order.customer) : "";
    return advanceReceipts.filter((r) => {
      const rem = Number(r.totalAmount || 0) - Number(r.utilizedAmount || 0);
      if (rem <= 0) return false;
      const rCustId = r.customer?.id ? String(r.customer.id) : "";
      if (selectedCustId) {
        return rCustId === selectedCustId;
      }
      return true;
    });
  }, [advanceReceipts, order]);

  const handleSettlePayment = async () => {
    if (!order) return;
    const tendered = Number(tenderedAmount);
    if (settlementMode === "ADVANCE" && tendered <= 0) {
      alert("Advance payment amount must be greater than zero!");
      return;
    }
    if (settlementMode === "SETTLE" && balanceDue > 0 && tendered < balanceDue) {
      alert("Tendered amount is less than the remaining balance due!");
      return;
    }

    const amountToRecord =
      settlementMode === "SETTLE"
        ? balanceDue
        : order.details.length === 0 || balanceDue <= 0
        ? tendered
        : Math.min(tendered, balanceDue);

    if (paymentMode === "LOYALTY_POINTS") {
      if (!currentCustomerId) {
        alert("Please select a registered customer to redeem Loyalty Points!");
        return;
      }
      const availPts = Number(customerLoyalty?.currentPointsBalance ?? 0);
      if (amountToRecord > availPts) {
        alert(`Insufficient loyalty points! Available: ${availPts} pts, Redeeming: ${amountToRecord} pts.`);
        return;
      }
    }

    try {
      let currentOrder = order;
      const defaultStatus = settlementMode === "ADVANCE" ? "PENDING" : "SERVED";
      const payload = prepareOrderPayload(order, defaultStatus);
      const createRes = await api.post("/api/v1/pos/restaurant/orders", payload);
      if (createRes.success && createRes.data) {
        currentOrder = createRes.data;
        setOrder(currentOrder);
      } else {
        alert(createRes.message || "Failed to save order before payment");
        return;
      }
      const settleRes = await api.post(`/api/v1/pos/restaurant/orders/${currentOrder.id}/settle`, {
        paymentMode: paymentMode || "CASH",
        amount: amountToRecord,
        referenceNumber: referenceNumber.trim() || null,
        isAdvance: settlementMode === "ADVANCE",
      });

      if (settlementMode === "ADVANCE" && settleRes.success && settleRes.data) {
        setOrder(settleRes.data);
        setShowSettlement(false);
        return;
      }

      const returnOutlet = searchParams.get("warehouseId") || order?.warehouse;
      const returnUrl = returnOutlet ? `/restaurant-pos/tables?warehouseId=${encodeURIComponent(String(returnOutlet))}` : "/restaurant-pos/tables";
      router.push(returnUrl);
    } catch (error) {
      console.error(error);
    }
  };

  const getProductName = (val: string | number) => {
    if (!val) return "Item";
    const found = products.find(p => p.id === Number(val) || String(p.id) === String(val) || p.name === val);
    return found?.name || val;
  };
  const getTableName = (val: string) => {
    if (!val) return "Takeaway";
    const found = restaurantSelectOptions.tables.find(t => t.value === val);
    if (found) return found.label;
    return val.startsWith("T-") || val.startsWith("T") ? `Table ${val}` : `Table (${val})`;
  };
  const getProductName = (val: string | number) => {
    if (!val) return "Item";
    const found = products.find(p => p.id === Number(val) || String(p.id) === String(val) || p.name === val);
    return found?.name || val;
  };
  const getTableName = (val: string) => {
    if (!val) return "Takeaway";
    const found = restaurantSelectOptions.tables.find(t => t.value === val);
    if (found) return found.label;
    return val.startsWith("T-") || val.startsWith("T") ? `Table ${val}` : `Table (${val})`;
  };

  if (!order) return <div className="p-10">Loading...</div>;

  const returnOutlet = searchParams.get("warehouseId") || order?.warehouse;
  const returnUrl = returnOutlet ? `/restaurant-pos/tables?warehouseId=${encodeURIComponent(String(returnOutlet))}` : "/restaurant-pos/tables";

  const returnOutlet = searchParams.get("warehouseId") || order?.warehouse;
  const returnUrl = returnOutlet ? `/restaurant-pos/tables?warehouseId=${encodeURIComponent(String(returnOutlet))}` : "/restaurant-pos/tables";

  return (
    <div className="flex h-screen w-full bg-slate-100 font-sans overflow-hidden">
      
      {/* Left Pane - Menu Grid */}
      <div className="flex-1 flex flex-col h-full bg-white">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 p-4">
          <div className="flex items-center gap-4">
            <button onClick={() => router.push(returnUrl)} className="rounded-full p-2 hover:bg-slate-100 transition-colors">
              <ArrowLeft size={20} className="text-slate-600" />
            </button>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900">Menu</h1>
              <p className="text-xs font-semibold text-slate-500">Punch items for {getTableName(order.tableNumber || "")}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {sessionStatus?.dayOpen && sessionStatus?.shiftOpen && sessionStatus.activeShift && (
              <div className="flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800 border border-emerald-200 shadow-sm">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>{sessionStatus.activeDay?.businessDate}</span>
                <span className="text-emerald-400">·</span>
                <span>{sessionStatus.activeShift.shiftNo} ({sessionStatus.activeShift.cashierName})</span>
              </div>
            )}

            {/* Customer Picker */}
            <div className="flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 border border-slate-200/60 shadow-sm">
              <Users size={13} className="text-emerald-600 shrink-0" />
              <span className="text-slate-500 text-[11px] font-bold uppercase">Customer:</span>
              <select
                value={currentCustomerId ? String(currentCustomerId) : ""}
                onChange={(e) => void handleCustomerChange(e.target.value)}
                className="bg-transparent font-bold text-slate-800 outline-none text-xs cursor-pointer max-w-[140px] truncate"
              >
                <option value="">Walk-in Customer</option>
                {customers.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            {currentCustomerId && (
              <div className="flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800 border border-amber-200 shadow-sm">
                <Award size={13} className="text-amber-600 shrink-0" />
                <span>{customerLoyalty?.loyaltyTier || "BRONZE"}</span>
                <span className="text-amber-400">·</span>
                <span>{customerLoyalty?.currentPointsBalance ?? 0} pts</span>
              </div>
            )}

            {/* Waiter Info / Picker */}
            <div className="flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 border border-slate-200/60 shadow-sm">
              <User size={13} className="text-blue-600 shrink-0" />
              <span className="text-slate-500 text-[11px] font-bold uppercase">Waiter:</span>
              <select
                value={order.waiterId ? String(order.waiterId) : ""}
                onChange={(e) => void handleWaiterChange(e.target.value)}
                className="bg-transparent font-bold text-slate-800 outline-none text-xs cursor-pointer max-w-[120px] truncate"
              >
                <option value="">{order.waiterName || "Unassigned"}</option>
                {waiters.map((w) => (
                  <option key={w.value} value={w.value}>
                    {w.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Categories */}
        {sessionStatus && (!sessionStatus.dayOpen || !sessionStatus.shiftOpen) && (
          <div className="px-4 pt-3">
            <RestaurantShiftDayBar
              compact
              warehouseId={returnOutlet || "3"}
              onSessionChange={(st) => setSessionStatus(st)}
            />
          </div>
        )}
        <div className="flex gap-2 overflow-x-auto p-4 hide-scrollbar">
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`whitespace-nowrap rounded-full px-5 py-2 text-sm font-bold transition-all ${
                activeCategory === cat 
                  ? "bg-slate-900 text-white shadow-md shadow-slate-900/20" 
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Product Grid */}
        <div className="flex-1 overflow-y-auto p-4">
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredProducts.map((p: any) => (
              <button
                key={p.id}
                onClick={() => handleAddItem(p)}
                className="group relative flex h-32 flex-col items-center justify-center rounded-3xl border-2 border-slate-100 bg-white p-4 transition-all hover:border-slate-300 hover:bg-slate-50 active:scale-95 shadow-sm"
              >
                <span className="text-center font-bold text-slate-800 leading-tight mb-2">{p.name}</span>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600">৳{p.price}</span>
                
                {/* Micro animation overlay */}
                <div className="absolute inset-0 rounded-3xl bg-slate-900 opacity-0 transition-opacity group-active:opacity-5 pointer-events-none" />
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Right Pane - Ticket/Cart */}
      <div className="w-[380px] bg-slate-50 border-l border-slate-200 flex flex-col h-full shadow-[-10px_0_30px_rgba(0,0,0,0.02)] z-10">
        
        {/* Ticket Header */}
        <div className="p-6 pb-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Current Order</span>
            <span className="rounded-full bg-blue-100 px-3 py-1 text-[10px] font-bold text-blue-700">{order.orderNo}</span>
          </div>
          <h2 className="text-2xl font-black text-slate-900">{getTableName(order.tableNumber || "Takeaway")}</h2>

          {/* Waiter Assignment */}
          <div className="mt-3.5 rounded-2xl bg-white border border-slate-200/80 p-3 shadow-sm">
            <div className="flex items-center justify-between mb-1.5">
              <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <User size={12} className="text-slate-400" />
                Assigned Waiter
              </span>
              {order.waiterName && (
                <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                  Assigned
                </span>
              )}
            </div>
            <select
              value={order.waiterId ? String(order.waiterId) : ""}
              onChange={(e) => void handleWaiterChange(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-800 outline-none focus:border-slate-900 focus:bg-white transition-all cursor-pointer truncate"
            >
              <option value="">-- Assign Waiter / Server --</option>
              {waiters.map((w) => (
                <option key={w.value} value={w.value}>
                  {w.label} {w.meta ? `(${w.meta})` : ""}
                </option>
              ))}
            </select>
          </div>

          {/* Waiter Assignment */}
          <div className="mt-3.5 rounded-2xl bg-white border border-slate-200/80 p-3 shadow-sm">
            <div className="flex items-center justify-between mb-1.5">
              <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <User size={12} className="text-slate-400" />
                Assigned Waiter
              </span>
              {order.waiterName && (
                <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                  Assigned
                </span>
              )}
            </div>
            <select
              value={order.waiterId ? String(order.waiterId) : ""}
              onChange={(e) => void handleWaiterChange(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-800 outline-none focus:border-slate-900 focus:bg-white transition-all cursor-pointer truncate"
            >
              <option value="">-- Assign Waiter / Server --</option>
              {waiters.map((w) => (
                <option key={w.value} value={w.value}>
                  {w.label} {w.meta ? `(${w.meta})` : ""}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Ticket Items */}
        <div className="flex-1 overflow-y-auto px-6 py-2 space-y-4">
          {order.details.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-slate-400">
              <span className="text-sm font-medium">No items added yet</span>
            </div>
          ) : (
            order.details.map(d => (
              <div key={d.id} className="flex flex-col gap-2 rounded-2xl bg-white p-4 shadow-sm border border-slate-100">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="font-bold text-slate-800 leading-tight">{getProductName((d as any).productId || (d as any).product)}</span>
                    {Number(d.vatRate ?? 0) > 0 && (
                      <span className="ml-2 text-[10px] font-semibold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                        VAT {d.vatRate}% {d.isVatInclusive ? "(Incl)" : "(Excl)"}
                      </span>
                    )}
                  </div>
                  <span className="font-bold text-slate-900">৳{d.lineTotal ?? 0}</span>
                </div>
                <div className="flex items-center justify-between mt-2">
                  <span className="text-xs font-semibold text-slate-500">৳{d.unitPrice ?? 0} each</span>
                  <span className="text-xs font-semibold text-slate-500">৳{d.unitPrice ?? 0} each</span>
                  <div className="flex items-center gap-3 rounded-full bg-slate-100 p-1">
                    <button onClick={() => handleUpdateQty(d.id, -1)} className="rounded-full bg-white p-1.5 text-slate-600 shadow-sm hover:text-red-600 transition-colors">
                      {d.quantity === 1 ? <Trash2 size={14} /> : <Minus size={14} />}
                    </button>
                    <span className="w-4 text-center text-sm font-bold">{d.quantity}</span>
                    <button onClick={() => handleUpdateQty(d.id, 1)} className="rounded-full bg-white p-1.5 text-slate-600 shadow-sm hover:text-emerald-600 transition-colors">
                      <Plus size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Ticket Footer / Checkout */}
        <div className="bg-white p-6 border-t border-slate-100 shadow-[0_-10px_30px_rgba(0,0,0,0.03)] rounded-t-3xl mt-2">
          <div className="space-y-1.5 mb-5">
            <div className="flex justify-between items-center text-xs">
              <span className="font-semibold text-slate-500">Subtotal (Excl. VAT)</span>
              <span className="font-bold text-slate-700">৳{order.subTotal ?? (order.totalAmount - (order.vatTotal ?? 0)).toFixed(2)}</span>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="font-semibold text-slate-500">Total VAT</span>
              <span className="font-bold text-slate-700">৳{order.vatTotal ?? 0}</span>
            </div>
            <div className="flex justify-between items-center pt-1.5 border-t border-slate-100">
              <span className="text-xs font-bold text-slate-500">Total Bill</span>
              <span className="text-xl font-black text-slate-900">৳{order.totalAmount}</span>
            </div>
            {alreadyPaidAmount > 0 && (
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-emerald-600">Advance Paid</span>
                <span className="text-sm font-black text-emerald-600">- ৳{alreadyPaidAmount}</span>
              </div>
            )}
            <div className="flex justify-between items-center border-t border-slate-100 pt-1.5">
              <span className="text-sm font-bold text-slate-700">Balance Due</span>
              <span className="text-2xl font-black text-rose-600">৳{balanceDue}</span>
            </div>
          </div>

          <div className="flex flex-col gap-2.5">
            <button
              onClick={handleSendToKitchen}
              disabled={order.details.length === 0 || submitting}
              className="group flex w-full items-center justify-center gap-2 rounded-2xl bg-orange-500 py-3.5 text-sm font-bold text-white transition-all hover:bg-orange-600 disabled:opacity-50 shadow-lg shadow-orange-500/20 active:scale-[0.98]"
            >
              <Send size={18} className={`transition-transform ${submitting ? "animate-pulse" : "group-hover:translate-x-1"}`} />
              {submitting ? "Sending..." : "Send to Kitchen (KOT)"}
            </button>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={submitting || (order.details.length > 0 && balanceDue <= 0)}
                onClick={() => {
                  setSettlementMode("ADVANCE");
                  setPaymentMode("CASH");
                  setReferenceNumber("");
                  setTenderedAmount("");
                  setShowSettlement(true);
                }}
                className="flex items-center justify-center gap-1.5 rounded-2xl border-2 border-emerald-600 bg-emerald-50 py-3.5 text-xs font-bold text-emerald-700 transition-all hover:bg-emerald-100 disabled:opacity-50"
              >
                <CreditCard size={15} />
                Take Advance
              </button>

              <button
                type="button"
                disabled={order.details.length === 0 || submitting}
                onClick={() => {
                  setSettlementMode("SETTLE");
                  setPaymentMode("CASH");
                  setReferenceNumber("");
                  setTenderedAmount(balanceDue.toString());
                  setShowSettlement(true);
                }}
                className="flex items-center justify-center gap-1.5 rounded-2xl bg-slate-900 py-3.5 text-xs font-bold text-white transition-all hover:bg-slate-800 disabled:opacity-50 shadow-lg shadow-slate-900/20"
              >
                <CreditCard size={15} />
                Settle Bill
              </button>
            </div>
          </div>
        </div>

      </div>

      {/* Settlement / Advance Modal Overlay */}
      {showSettlement && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-2xl">
            <h2 className="mb-4 text-2xl font-black text-slate-900 text-center">
              {settlementMode === "ADVANCE" ? "Take Advance Payment" : "Settle Final Bill"}
            </h2>

            <div className="mb-5 rounded-2xl bg-slate-50 p-4 border border-slate-100 space-y-1.5">
              <div className="flex justify-between text-xs font-semibold text-slate-500">
                <span>Subtotal (Excl. VAT):</span>
                <span>৳{order.subTotal ?? (order.totalAmount - (order.vatTotal ?? 0)).toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-xs font-semibold text-slate-500">
                <span>Total VAT:</span>
                <span>৳{order.vatTotal ?? 0}</span>
              </div>
              <div className="flex justify-between text-xs font-bold text-slate-700 pt-1 border-t border-slate-200/60">
                <span>Total Bill:</span>
                <span>৳{order.totalAmount}</span>
              </div>
              {alreadyPaidAmount > 0 && (
                <div className="flex justify-between text-xs font-bold text-emerald-600">
                  <span>Advance Already Paid:</span>
                  <span>- ৳{alreadyPaidAmount}</span>
                </div>
              )}
              <div className="flex justify-between items-center border-t border-slate-200 pt-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Balance Due
                </span>
                <span className="text-2xl font-black text-rose-600">৳{balanceDue}</span>
              </div>
            </div>

            {currentCustomerId ? (
              <div className="mb-4 flex items-center justify-between rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-2.5 text-xs">
                <span className="flex items-center gap-1.5 font-bold text-amber-900">
                  <Award size={15} className="text-amber-600" />
                  Loyalty ({customerLoyalty?.loyaltyTier || "BRONZE"}):{" "}
                  <strong className="font-black">{customerLoyalty?.currentPointsBalance ?? 0} pts</strong>
                </span>
                <span className="font-bold text-emerald-700">
                  Earn +
                  {Math.floor(
                    Math.max(
                      0,
                      Number(order.totalAmount || 0) -
                        (paymentMode === "LOYALTY_POINTS" ? Number(tenderedAmount || 0) : 0)
                    ) / 10
                  )}{" "}
                  pts
                </span>
              </div>
            ) : (
              <div className="mb-4 grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">
                    Walk-in Name
                  </label>
                  <input
                    type="text"
                    value={order.walkInCustomerName || ""}
                    onChange={(e) =>
                      setOrder((prev) =>
                        prev ? { ...prev, walkInCustomerName: e.target.value } : prev,
                      )
                    }
                    placeholder="Customer name"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium outline-none focus:border-slate-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">
                    Mobile No.
                  </label>
                  <input
                    type="text"
                    value={order.walkInCustomerPhone || ""}
                    onChange={(e) =>
                      setOrder((prev) =>
                        prev ? { ...prev, walkInCustomerPhone: e.target.value } : prev,
                      )
                    }
                    placeholder="01XXXXXXXXX"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium outline-none focus:border-slate-900"
                  />
                </div>
              </div>
            )}

            <div className="mb-4 grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-600">
                  Payment Mode
                </label>
                <select
                  value={paymentMode}
                  onChange={(e) => {
                    const nextMode = e.target.value;
                    setPaymentMode(nextMode);
                    if (nextMode === "LOYALTY_POINTS") {
                      const availPts = Number(customerLoyalty?.currentPointsBalance ?? 0);
                      const suggested = balanceDue > 0 ? Math.min(availPts, balanceDue) : availPts;
                      setTenderedAmount(String(suggested));
                      if (!referenceNumber) {
                        setReferenceNumber("LOYALTY-REDEEM");
                      }
                    }
                  }}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold outline-none focus:border-slate-900"
                >
                  <option value="CASH">Cash</option>
                  <option value="CARD">Card</option>
                  <option value="MFS">MFS (bKash/Nagad)</option>
                  <option value="ADVANCE_RECEIPT">Advance Receipt / Deposit</option>
                  <option value="LOYALTY_POINTS">Loyalty Points</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-600">
                  {paymentMode === "ADVANCE_RECEIPT" ? "Receipt No *" : "Reference / TrxID"}
                </label>
                {paymentMode === "ADVANCE_RECEIPT" && availableCustomerReceipts.length > 0 ? (
                  <select
                    value={referenceNumber}
                    onChange={(e) => {
                      const recNo = e.target.value;
                      setReferenceNumber(recNo);
                      const found = availableCustomerReceipts.find(
                        (r) => String(r.receiptNo) === recNo,
                      );
                      if (found) {
                        const avail =
                          Number(found.totalAmount || 0) - Number(found.utilizedAmount || 0);
                        const suggested =
                          balanceDue > 0 ? Math.min(avail, balanceDue) : avail;
                        setTenderedAmount(String(suggested));
                      }
                    }}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold outline-none focus:border-slate-900"
                  >
                    <option value="">Select Advance Receipt...</option>
                    {availableCustomerReceipts.map((r) => {
                      const avail =
                        Number(r.totalAmount || 0) - Number(r.utilizedAmount || 0);
                      const payer =
                        r.customer?.name || r.walkInCustomerName || "Walk-in";
                      return (
                        <option key={r.id || r.receiptNo} value={r.receiptNo}>
                          {r.receiptNo} — {payer} (Avail: ৳{avail})
                        </option>
                      );
                    })}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={referenceNumber}
                    onChange={(e) => setReferenceNumber(e.target.value)}
                    placeholder={
                      paymentMode === "ADVANCE_RECEIPT" ? "Enter Receipt No" : "Optional"
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium outline-none focus:border-slate-900"
                  />
                )}
              </div>
            </div>

            <div className="mb-6">
              <label className="mb-2 block text-sm font-bold text-slate-700">
                {settlementMode === "ADVANCE" ? "Advance Amount (৳)" : "Tendered Amount (৳)"}
              </label>
              <input
                type="number"
                value={tenderedAmount}
                onChange={(e) => setTenderedAmount(e.target.value)}
                placeholder="0.00"
                className="w-full rounded-2xl border-2 border-slate-200 p-3.5 text-center text-2xl font-bold outline-none transition-all focus:border-slate-900 focus:ring-4 focus:ring-slate-900/10"
                autoFocus
              />
              {settlementMode === "SETTLE" ? (
                <div className="mt-2.5 flex justify-between px-2 text-xs font-bold">
                  <span className="text-slate-500">Change Due:</span>
                  <span className="text-emerald-600">
                    ৳{Math.max(0, Number(tenderedAmount) - balanceDue)}
                  </span>
                </div>
              ) : (
                <div className="mt-2.5 flex justify-between px-2 text-xs font-bold">
                  <span className="text-slate-500">Remaining Balance After Advance:</span>
                  <span className="text-amber-600">
                    ৳{Math.max(0, balanceDue - Number(tenderedAmount || 0))}
                  </span>
                </div>
              )}
            </div>

            <div className="flex gap-4">
              <button
                type="button"
                onClick={() => setShowSettlement(false)}
                className="flex-1 rounded-2xl bg-slate-100 py-3.5 text-sm font-bold text-slate-600 hover:bg-slate-200 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSettlePayment}
                className="flex-[2] rounded-2xl bg-emerald-500 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-500/20 transition-all hover:bg-emerald-600 active:scale-[0.98]"
              >
                {settlementMode === "ADVANCE" ? "Record Advance" : "Confirm Settlement"}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default function TerminalPage() {
  return (
    <React.Suspense fallback={<div className="flex h-screen items-center justify-center font-sans text-slate-500">Loading POS Terminal...</div>}>
      <TerminalContent />
    </React.Suspense>
  );
}
