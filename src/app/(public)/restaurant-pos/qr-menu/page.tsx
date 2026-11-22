"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  ChefHat,
  Clock,
  LayoutGrid,
  Minus,
  Phone,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  Send,
  ShoppingBag,
  Sparkles,
  Store,
  Trash2,
  User,
  Users,
  UtensilsCrossed,
  X,
} from "lucide-react";
import {
  createQrTableOrder,
  fetchQrActiveOrders,
  fetchQrMenuProducts,
  fetchQrOutlets,
  fetchQrTables,
} from "@/services/restaurant-pos/restaurant-qr-service";
import type { RestaurantTableRecord } from "@/types/restaurant-pos/restaurant-table";

interface MenuProduct {
  id: number;
  name: string;
  sku?: string;
  price: number;
  categoryName: string;
  description?: string;
  imageUrl?: string;
}

interface CartItem {
  productId: number;
  name: string;
  unitPrice: number;
  quantity: number;
  imageUrl?: string;
}

interface ActiveTableOrder {
  id: number;
  orderNo: string;
  tableNumber: string;
  status: string;
  totalAmount: number;
  walkInCustomerName?: string;
  walkInCustomerPhone?: string;
  details: Array<{
    id: number;
    productId?: number;
    productName?: string;
    product?: string | number | { id?: number; name?: string };
    quantity: number;
    unitPrice: number;
    lineTotal: number;
    status?: string;
  }>;
}

/**
 *Deterministic SVG QR code renderer for table cards (also paired with standard QR image API).
 */
function TableQrGraphic({ url, size = 136 }: { url: string; size?: number }) {
  const [imgFailed, setImgFailed] = useState(false);
  const qrApiUrl = `https://api.qrserver.com/v1/create-qr-code/?size=${size * 2}x${
    size * 2
  }&margin=6&data=${encodeURIComponent(url)}`;

  const modules = 23;
  const grid = useMemo(() => {
    const matrix: boolean[][] = Array.from({ length: modules }, () =>
      Array(modules).fill(false),
    );
    const drawFinder = (r0: number, c0: number) => {
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 7; c++) {
          const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
          const isCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          matrix[r0 + r][c0 + c] = isBorder || isCenter;
        }
      }
    };
    drawFinder(0, 0);
    drawFinder(0, modules - 7);
    drawFinder(modules - 7, 0);

    let hash = 2166136261;
    for (let i = 0; i < url.length; i++) {
      hash ^= url.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    let seed = Math.abs(hash) || 9876543;
    for (let r = 0; r < modules; r++) {
      for (let c = 0; c < modules; c++) {
        const inTL = r < 8 && c < 8;
        const inTR = r < 8 && c >= modules - 8;
        const inBL = r >= modules - 8 && c < 8;
        if (inTL || inTR || inBL) continue;
        seed = (seed * 1664525 + 1013904223) % 4294967296;
        matrix[r][c] = (seed & 1) === 1;
      }
    }
    return matrix;
  }, [url]);

  if (!imgFailed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={qrApiUrl}
        alt="Table QR Code"
        width={size}
        height={size}
        className="rounded-xl bg-white p-1.5 object-contain"
        onError={() => setImgFailed(true)}
      />
    );
  }

  const cell = size / modules;
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className="rounded-xl bg-white p-1.5"
    >
      {grid.map((row, r) =>
        row.map((on, c) =>
          on ? (
            <rect
              key={`${r}-${c}`}
              x={c * cell}
              y={r * cell}
              width={cell + 0.25}
              height={cell + 0.25}
              fill="#0f172a"
            />
          ) : null,
        ),
      )}
    </svg>
  );
}

/**
 * Tiny product thumbnail image (`56×56px`) with automatic food/drink visual fallback
 * when a product does not have a custom uploaded image URL.
 */
function ProductTinyThumbnail({
  name,
  category,
  imageUrl,
  size = "md",
}: {
  name: string;
  category?: string;
  imageUrl?: string;
  size?: "sm" | "md";
}) {
  const [imgErr, setImgErr] = useState(false);

  const fallbackMeta = useMemo(() => {
    const text = `${name} ${category || ""}`.toLowerCase();
    if (/(pizza|flatbread)/.test(text))
      return { emoji: "🍕", bg: "from-orange-100 to-amber-50 border-orange-200/80" };
    if (/(burger|sandwich|sub|wrap|shawarma)/.test(text))
      return { emoji: "🍔", bg: "from-amber-100 to-yellow-50 border-amber-200/80" };
    if (/(pasta|spaghetti|noodle|chowmein|ramen)/.test(text))
      return { emoji: "🍝", bg: "from-rose-100 to-orange-50 border-rose-200/80" };
    if (/(biryani|rice|polao|khichuri|tehari|fried rice)/.test(text))
      return { emoji: "🍛", bg: "from-yellow-100 to-amber-50 border-yellow-200/80" };
    if (/(chicken|grill|kebab|steak|beef|mutton|meat|bbq)/.test(text))
      return { emoji: "🍗", bg: "from-orange-100 to-red-50 border-orange-200/80" };
    if (/(fish|Prawn|shrimp|seafood)/.test(text))
      return { emoji: "🍤", bg: "from-sky-100 to-cyan-50 border-sky-200/80" };
    if (/(salad|veg|soup)/.test(text))
      return { emoji: "🥗", bg: "from-emerald-100 to-teal-50 border-emerald-200/80" };
    if (/(coffee|latte|cappuccino|espresso|tea|chai)/.test(text))
      return { emoji: "☕", bg: "from-stone-200 to-amber-50 border-stone-300/80" };
    if (/(juice|coke|pepsi|sprite|water|drink|soda|mojito|lassi|shake|smoothie|beverage)/.test(text))
      return { emoji: "🥤", bg: "from-cyan-100 to-blue-50 border-cyan-200/80" };
    if (/(cake|tiramisu|ice cream|pastry|sweet|dessert|brownie|pudding)/.test(text))
      return { emoji: "🍰", bg: "from-pink-100 to-rose-50 border-pink-200/80" };
    if (/(fries|bread|naan|paratha|starter|appetizer|snack|momo|samosa)/.test(text))
      return { emoji: "🍟", bg: "from-amber-100 to-orange-50 border-amber-200/80" };
    return { emoji: "🍽️", bg: "from-slate-100 to-slate-50 border-slate-200/80" };
  }, [name, category]);

  const dimClasses = size === "sm" ? "h-11 w-11 rounded-xl text-lg" : "h-14 w-14 rounded-2xl text-2xl";

  if (imageUrl && !imgErr) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={imageUrl}
        alt={name}
        onError={() => setImgErr(true)}
        className={`${dimClasses} shrink-0 border border-slate-200 bg-slate-100 object-cover shadow-2xs`}
      />
    );
  }

  return (
    <div
      className={`${dimClasses} shrink-0 flex items-center justify-center border bg-gradient-to-br ${fallbackMeta.bg} shadow-2xs select-none`}
      title={name}
    >
      <span role="img" aria-label={name}>
        {fallbackMeta.emoji}
      </span>
    </div>
  );
}

function QrMenuContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const paramWarehouseId = searchParams.get("warehouseId") || "";
  const paramTable = searchParams.get("table") || "";

  const [outlets, setOutlets] = useState<{ value: string; label: string }[]>([]);
  const [selectedOutlet, setSelectedOutlet] = useState<string>(paramWarehouseId);
  const [tables, setTables] = useState<RestaurantTableRecord[]>([]);
  const [selectedTable, setSelectedTable] = useState<string>(paramTable);

  // View step:
  // - "TABLES_QR": Shows all restaurant tables with their visible QR codes to scan/select
  // - "PRODUCTS": Shows the QR Product menu (with tiny images) for the scanned/selected table
  // - "STATUS": Shows live kitchen status for the table's active order
  const [viewMode, setViewMode] = useState<"TABLES_QR" | "PRODUCTS" | "STATUS">(
    paramTable ? "PRODUCTS" : "TABLES_QR",
  );

  const [products, setProducts] = useState<MenuProduct[]>([]);
  const [activeCategory, setActiveCategory] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [loadingMenu, setLoadingMenu] = useState<boolean>(true);
  const [loadingTables, setLoadingTables] = useState<boolean>(false);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState<boolean>(false);

  const [guestName, setGuestName] = useState<string>("");
  const [guestPhone, setGuestPhone] = useState<string>("");
  const [activeOrder, setActiveOrder] = useState<ActiveTableOrder | null>(null);
  const [allActiveOrders, setAllActiveOrders] = useState<ActiveTableOrder[]>([]);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [orderSuccessBanner, setOrderSuccessBanner] = useState<string>("");
  const [errorBanner, setErrorBanner] = useState<string>("");

  // Sync URL ?table= param if scanned directly
  useEffect(() => {
    if (paramTable) {
      setSelectedTable(paramTable);
      setViewMode("PRODUCTS");
    }
  }, [paramTable]);

  // 1. Load outlets and menu products (with primary image URLs) via dedicated QR endpoints
  useEffect(() => {
    let cancelled = false;
    async function initMenu() {
      try {
        setLoadingMenu(true);
        const [whList, prodList] = await Promise.all([
          fetchQrOutlets().catch(() => []),
          fetchQrMenuProducts().catch(() => []),
        ]);

        if (cancelled) return;

        setOutlets(whList);
        let initialOutlet = paramWarehouseId;
        if (!initialOutlet) {
          const saved =
            typeof window !== "undefined" ? localStorage.getItem("restaurant_pos_outlet") : null;
          if (saved && whList.some((w) => w.value === saved)) {
            initialOutlet = saved;
          } else if (whList.length > 0) {
            initialOutlet = whList[0].value;
          }
        }
        setSelectedOutlet(initialOutlet);
        setProducts(prodList);
      } finally {
        if (!cancelled) setLoadingMenu(false);
      }
    }
    void initMenu();
    return () => {
      cancelled = true;
    };
  }, [paramWarehouseId]);

  // 2. Load tables for selected outlet via dedicated QR endpoint
  useEffect(() => {
    let cancelled = false;
    if (!selectedOutlet) return;
    setLoadingTables(true);
    fetchQrTables(selectedOutlet)
      .then((list) => {
        if (cancelled) return;
        setTables(list);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingTables(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedOutlet]);

  // 3. Load active orders for outlet & selected table via dedicated QR endpoint
  const loadActiveOrders = useCallback(async () => {
    try {
      const activeList = await fetchQrActiveOrders(selectedOutlet || null);
      setAllActiveOrders(activeList);

      if (selectedTable) {
        const found = activeList.find(
          (o) =>
            String(o.tableNumber || "").trim().toLowerCase() ===
            String(selectedTable).trim().toLowerCase(),
        );
        setActiveOrder(found || null);
        if (found?.walkInCustomerName && !guestName) setGuestName(found.walkInCustomerName);
        if (found?.walkInCustomerPhone && !guestPhone) setGuestPhone(found.walkInCustomerPhone);
      } else {
        setActiveOrder(null);
      }
    } catch {
      // ignore
    }
  }, [selectedOutlet, selectedTable, guestName, guestPhone]);

  useEffect(() => {
    void loadActiveOrders();
    const timer = setInterval(() => {
      void loadActiveOrders();
    }, 5000);
    return () => clearInterval(timer);
  }, [loadActiveOrders]);

  const categories = useMemo(() => {
    const set = new Set(products.map((p) => p.categoryName));
    return ["All", ...Array.from(set)];
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesCat = activeCategory === "All" || p.categoryName === activeCategory;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q || p.name.toLowerCase().includes(q) || p.categoryName.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [products, activeCategory, searchQuery]);

  const getCartQty = (productId: number) => {
    return cart.find((c) => c.productId === productId)?.quantity ?? 0;
  };

  const updateCartItem = (product: MenuProduct, delta: number) => {
    setOrderSuccessBanner("");
    setCart((prev) => {
      const idx = prev.findIndex((c) => c.productId === product.id);
      if (idx >= 0) {
        const nextQty = prev[idx].quantity + delta;
        if (nextQty <= 0) {
          return prev.filter((c) => c.productId !== product.id);
        }
        const copy = [...prev];
        copy[idx] = { ...copy[idx], quantity: nextQty };
        return copy;
      }
      if (delta > 0) {
        return [
          ...prev,
          {
            productId: product.id,
            name: product.name,
            unitPrice: product.price,
            quantity: delta,
            imageUrl: product.imageUrl,
          },
        ];
      }
      return prev;
    });
  };

  const cartTotalItems = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart],
  );

  const cartTotalAmount = useMemo(
    () => Number(cart.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0).toFixed(2)),
    [cart],
  );

  const handleSelectTableQr = (tableNumber: string) => {
    setSelectedTable(tableNumber);
    setViewMode("PRODUCTS");
    setErrorBanner("");
    const nextUrl = `/restaurant-pos/qr-menu?warehouseId=${encodeURIComponent(
      selectedOutlet,
    )}&table=${encodeURIComponent(tableNumber)}`;
    router.replace(nextUrl, { scroll: false });
  };

  const handlePlaceQrOrder = async () => {
    if (!selectedTable) {
      setErrorBanner("Please scan or select a table first.");
      setViewMode("TABLES_QR");
      return;
    }
    if (cart.length === 0) {
      setErrorBanner("Your cart is empty. Add products from the QR menu first.");
      return;
    }

    try {
      setSubmitting(true);
      setErrorBanner("");
      setOrderSuccessBanner("");

      const now = new Date();
      const pad = (n: number) => String(n).padStart(2, "0");
      const localDateTimeStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(
        now.getDate(),
      )}T${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;

      const payload = {
        orderNo: `QR-${Date.now()}`,
        orderDate: localDateTimeStr,
        tableNumber: selectedTable,
        orderType: "DINE_IN",
        type: "SALES",
        status: "NEW",
        warehouseId: selectedOutlet ? Number(selectedOutlet) : null,
        warehouse: selectedOutlet ? { id: Number(selectedOutlet) } : null,
        walkInCustomerName: guestName.trim() || `Table ${selectedTable} Guest`,
        walkInCustomerPhone: guestPhone.trim() || null,
        totalAmount: cartTotalAmount,
        details: cart.map((item) => ({
          productId: item.productId,
          product: { id: item.productId },
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          lineTotal: Number((item.quantity * item.unitPrice).toFixed(2)),
          status: "PENDING",
        })),
      };

      const createRes = await createQrTableOrder(payload);
      if (!createRes.success || !createRes.data) {
        setErrorBanner(createRes.message || "Could not submit your order. Please ask a waiter.");
        return;
      }

      setCart([]);
      setIsCartOpen(false);
      setViewMode("STATUS");
      setOrderSuccessBanner(
        `Order sent to Kitchen for Table ${selectedTable}! Your food is being prepared.`,
      );
      await loadActiveOrders();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : "Failed to place QR order.");
    } finally {
      setSubmitting(false);
    }
  };

  const resolveProductForDetail = (detail: ActiveTableOrder["details"][number]) => {
    const pid = Number(
      detail.productId ||
        (typeof detail.product === "object" ? detail.product?.id : detail.product),
    );
    return products.find((p) => p.id === pid);
  };

  const resolveItemName = (detail: ActiveTableOrder["details"][number]) => {
    if (detail.productName) return detail.productName;
    if (typeof detail.product === "object" && detail.product?.name) return detail.product.name;
    const found = resolveProductForDetail(detail);
    return found?.name || `Item #${detail.productId || detail.id}`;
  };

  const outletLabel =
    outlets.find((o) => o.value === selectedOutlet)?.label || "Restaurant QR Menu";
  const currentTableObj = tables.find((t) => t.tableNumber === selectedTable);
  const origin =
    typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";

  return (
    <div className="min-h-screen bg-slate-50 pb-28 font-sans">
      {/* Standalone Customer Header (No ERP Sidebar / Main Layout) */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md px-4 py-3.5 shadow-2xs">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {viewMode !== "TABLES_QR" && (
              <button
                type="button"
                onClick={() => {
                  setViewMode("TABLES_QR");
                  router.replace(
                    `/restaurant-pos/qr-menu?warehouseId=${encodeURIComponent(selectedOutlet)}`,
                    { scroll: false },
                  );
                }}
                title="Back to All Table QR Codes"
                className="flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <ArrowLeft size={18} />
              </button>
            )}
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-900 text-white shadow-xs">
              <QrCode size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-black tracking-tight text-slate-900">
                  {outletLabel}
                </h1>
                <span className="rounded-full bg-orange-100 px-2.5 py-0.5 text-[10px] font-black uppercase text-orange-700">
                  QR Ordering
                </span>
              </div>
              <p className="text-xs font-medium text-slate-500">
                {viewMode === "TABLES_QR"
                  ? "Scan your Table QR Code below or tap a table to view products & order"
                  : `Ordering for Table ${selectedTable}${
                      currentTableObj?.name ? ` (${currentTableObj.name})` : ""
                    }`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Outlet selector when viewing tables */}
            {viewMode === "TABLES_QR" && outlets.length > 1 && (
              <div className="flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-1.5">
                <Store size={14} className="text-slate-400" />
                <select
                  value={selectedOutlet}
                  onChange={(e) => setSelectedOutlet(e.target.value)}
                  className="bg-transparent text-xs font-bold text-slate-800 outline-none cursor-pointer"
                >
                  {outlets.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Selected Table Pill when inside Product Menu */}
            {viewMode !== "TABLES_QR" && selectedTable && (
              <button
                type="button"
                onClick={() => setViewMode("TABLES_QR")}
                className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-left hover:bg-emerald-100/70 transition-colors cursor-pointer"
                title="Switch Table or View Table QR"
              >
                <QrCode size={15} className="text-emerald-700" />
                <div>
                  <span className="block text-[9px] font-black uppercase tracking-wider text-emerald-600">
                    Table QR
                  </span>
                  <span className="text-xs font-black text-emerald-950">{selectedTable}</span>
                </div>
              </button>
            )}
          </div>
        </div>

        {/* Step Navigation Bar */}
        <div className="mx-auto mt-3 flex max-w-4xl gap-2">
          <button
            type="button"
            onClick={() => setViewMode("TABLES_QR")}
            className={`flex-1 flex items-center justify-center gap-2 rounded-xl py-2 text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${
              viewMode === "TABLES_QR"
                ? "bg-slate-900 text-white shadow-xs"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            <LayoutGrid size={14} />
            1. Tables & QR Codes
          </button>

          <button
            type="button"
            onClick={() => {
              if (!selectedTable && tables.length > 0) {
                setSelectedTable(tables[0].tableNumber);
              }
              setViewMode("PRODUCTS");
            }}
            className={`flex-1 flex items-center justify-center gap-2 rounded-xl py-2 text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${
              viewMode === "PRODUCTS"
                ? "bg-orange-500 text-white shadow-xs"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            <UtensilsCrossed size={14} />
            2. QR Products {selectedTable ? `(${selectedTable})` : ""}
          </button>

          <button
            type="button"
            onClick={() => setViewMode("STATUS")}
            className={`flex-1 flex items-center justify-center gap-2 rounded-xl py-2 text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${
              viewMode === "STATUS"
                ? "bg-slate-900 text-white shadow-xs"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            <ChefHat size={14} />
            3. Live Order Status
            {activeOrder && (
              <span className="rounded-full bg-orange-500 px-2 py-0.5 text-[10px] font-black text-white">
                {activeOrder.details?.length || 0}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-4xl px-4 pt-5">
        {orderSuccessBanner && (
          <div className="mb-4 flex items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-bold text-emerald-800 shadow-2xs">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
              <span>{orderSuccessBanner}</span>
            </div>
            <button onClick={() => setOrderSuccessBanner("")} className="text-emerald-600">
              <X size={15} />
            </button>
          </div>
        )}

        {errorBanner && (
          <div className="mb-4 flex items-center justify-between rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs font-bold text-rose-700">
            <span>{errorBanner}</span>
            <button onClick={() => setErrorBanner("")} className="text-rose-600">
              <X size={15} />
            </button>
          </div>
        )}

        {/* STEP 1: VISIBLE TABLES WITH QR CODES */}
        {viewMode === "TABLES_QR" && (
          <div>
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-black text-slate-900">
                  Select or Scan Your Table QR Code
                </h2>
                <p className="text-xs font-medium text-slate-500">
                  Scan the QR code on your table with your phone camera, or tap your table below to open the product menu.
                </p>
              </div>
              <span className="rounded-full bg-slate-200/80 px-3 py-1 text-xs font-bold text-slate-700">
                {tables.length} Tables
              </span>
            </div>

            {loadingTables ? (
              <div className="py-20 text-center text-sm font-semibold text-slate-400">
                Loading tables & QR codes...
              </div>
            ) : tables.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
                No tables found for this outlet.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
                {tables.map((tbl) => {
                  const tableQrUrl = `${origin}/restaurant-pos/qr-menu?warehouseId=${encodeURIComponent(
                    selectedOutlet,
                  )}&table=${encodeURIComponent(tbl.tableNumber)}`;
                  const activeOrd = allActiveOrders.find(
                    (o) =>
                      String(o.tableNumber || "").trim().toLowerCase() ===
                      String(tbl.tableNumber).trim().toLowerCase(),
                  );
                  const isOccupied = Boolean(activeOrd) || tbl.status === "OCCUPIED";

                  return (
                    <div
                      key={tbl.id}
                      onClick={() => handleSelectTableQr(tbl.tableNumber)}
                      className="group flex flex-col items-center justify-between rounded-3xl border-2 border-slate-200/90 bg-white p-5 text-center shadow-xs transition-all hover:-translate-y-0.5 hover:border-orange-400 hover:shadow-md cursor-pointer"
                    >
                      {/* Table Header */}
                      <div className="flex w-full items-center justify-between mb-2">
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-600">
                          {tbl.section || "Main Dining"}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase ${
                            isOccupied
                              ? "bg-rose-100 text-rose-700"
                              : "bg-emerald-100 text-emerald-700"
                          }`}
                        >
                          {isOccupied ? "Occupied" : "Available"}
                        </span>
                      </div>

                      <h3 className="text-xl font-black text-slate-900">{tbl.tableNumber}</h3>
                      <p className="text-xs font-semibold text-slate-500 mb-3">
                        {tbl.name || "Dining Table"} ·{" "}
                        <span className="inline-flex items-center gap-0.5">
                          <Users size={11} /> {tbl.capacity} Seats
                        </span>
                      </p>

                      {/* Visible Table QR Code */}
                      <div className="my-1 rounded-2xl border border-slate-200 bg-slate-50 p-2.5 shadow-inner group-hover:border-orange-200">
                        <TableQrGraphic url={tableQrUrl} size={136} />
                      </div>

                      <p className="mt-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Scan QR or Tap to Order
                      </p>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectTableQr(tbl.tableNumber);
                        }}
                        className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-2xl bg-slate-900 py-2.5 text-xs font-black uppercase tracking-wider text-white transition-all group-hover:bg-orange-500"
                      >
                        <QrCode size={14} />
                        Open {tbl.tableNumber} Menu
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* STEP 2: QR PRODUCT MENU WITH TINY PRODUCT IMAGES */}
        {viewMode === "PRODUCTS" && (
          <>
            {/* Active Table Banner */}
            <div className="mb-4 flex items-center justify-between rounded-2xl border border-orange-200/80 bg-gradient-to-r from-orange-50 via-white to-amber-50/50 px-4 py-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500 text-white font-black text-xs shadow-xs">
                  {selectedTable || "—"}
                </div>
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-orange-600">
                    Table QR Menu Active
                  </span>
                  <h2 className="text-sm font-black text-slate-900">
                    Table {selectedTable || "—"} {currentTableObj?.name ? `· ${currentTableObj.name}` : ""}
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewMode("TABLES_QR")}
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Change Table QR
              </button>
            </div>

            {/* Search Bar */}
            <div className="relative mb-3">
              <Search
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search dishes, drinks, desserts..."
                className="w-full rounded-2xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm font-medium text-slate-900 outline-none focus:border-slate-900 shadow-2xs"
              />
            </div>

            {/* Category Pills */}
            <div className="mb-4 flex gap-2 overflow-x-auto pb-1 hide-scrollbar">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                    activeCategory === cat
                      ? "bg-orange-500 text-white shadow-xs"
                      : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* QR Product Grid with Tiny Product Images */}
            {loadingMenu ? (
              <div className="py-20 text-center text-sm font-semibold text-slate-400">
                Loading QR products...
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-slate-200 bg-white p-12 text-center text-sm text-slate-400">
                No products match your search.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {filteredProducts.map((item) => {
                  const qty = getCartQty(item.id);
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3.5 rounded-3xl border border-slate-200/80 bg-white p-3.5 shadow-2xs transition-all hover:border-slate-300"
                    >
                      {/* Tiny Product Image + Details */}
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <ProductTinyThumbnail
                          name={item.name}
                          category={item.categoryName}
                          imageUrl={item.imageUrl}
                        />
                        <div className="min-w-0 flex-1">
                          <span className="inline-block rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-500 mb-0.5">
                            {item.categoryName}
                          </span>
                          <h3 className="font-black text-slate-900 text-sm leading-snug truncate">
                            {item.name}
                          </h3>
                          <p className="mt-0.5 text-sm font-black text-orange-600">
                            ৳{item.price.toLocaleString()}
                          </p>
                        </div>
                      </div>

                      {/* Add to Order Controls */}
                      {qty === 0 ? (
                        <button
                          type="button"
                          onClick={() => updateCartItem(item, 1)}
                          className="flex shrink-0 items-center gap-1 rounded-2xl bg-slate-900 px-4 py-2.5 text-xs font-black uppercase text-white shadow-xs transition-all hover:bg-orange-500 active:scale-95 cursor-pointer"
                        >
                          <Plus size={14} />
                          Add
                        </button>
                      ) : (
                        <div className="flex shrink-0 items-center gap-2 rounded-2xl bg-orange-50 border border-orange-200 p-1">
                          <button
                            type="button"
                            onClick={() => updateCartItem(item, -1)}
                            className="rounded-xl bg-white p-1.5 text-orange-700 shadow-2xs hover:bg-orange-100 cursor-pointer"
                          >
                            {qty === 1 ? <Trash2 size={14} /> : <Minus size={14} />}
                          </button>
                          <span className="w-5 text-center text-xs font-black text-orange-950">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateCartItem(item, 1)}
                            className="rounded-xl bg-orange-500 p-1.5 text-white shadow-2xs hover:bg-orange-600 cursor-pointer"
                          >
                            <Plus size={14} />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* STEP 3: LIVE TABLE ORDER STATUS */}
        {viewMode === "STATUS" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-3xl border border-slate-200 bg-white p-5 shadow-2xs">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                  Table {selectedTable || "—"} {currentTableObj?.name ? `· ${currentTableObj.name}` : ""}
                </span>
                <h2 className="text-lg font-black text-slate-900">
                  {activeOrder ? `Active Order #${activeOrder.orderNo}` : "No Active Order Yet"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => void loadActiveOrders()}
                className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <RefreshCw size={13} />
                Refresh
              </button>
            </div>

            {!activeOrder ? (
              <div className="rounded-3xl border border-dashed border-slate-200 bg-white p-10 text-center">
                <ChefHat size={36} className="mx-auto mb-2 text-slate-300" />
                <p className="text-sm font-bold text-slate-700">
                  No items have been sent to the kitchen for Table {selectedTable || "—"} yet.
                </p>
                <button
                  type="button"
                  onClick={() => setViewMode("PRODUCTS")}
                  className="mt-4 rounded-2xl bg-orange-500 px-5 py-2.5 text-xs font-black uppercase text-white shadow-xs hover:bg-orange-600 cursor-pointer"
                >
                  Browse QR Products & Order
                </button>
              </div>
            ) : (
              <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <Sparkles size={16} className="text-orange-500" />
                    <span className="text-xs font-black uppercase tracking-wider text-slate-600">
                      Ordered Products & Kitchen Status
                    </span>
                  </div>
                  <span className="rounded-full bg-orange-100 px-3 py-1 text-[11px] font-black text-orange-800">
                    {activeOrder.status.replaceAll("_", " ")}
                  </span>
                </div>

                <div className="divide-y divide-slate-100">
                  {(activeOrder.details || []).map((line, idx) => {
                    const st = String(line.status || "PENDING").toUpperCase();
                    const prod = resolveProductForDetail(line);
                    const itemName = resolveItemName(line);
                    return (
                      <div key={line.id || idx} className="flex items-center justify-between py-3">
                        <div className="flex items-center gap-3">
                          <ProductTinyThumbnail
                            name={itemName}
                            category={prod?.categoryName}
                            imageUrl={prod?.imageUrl}
                            size="sm"
                          />
                          <div>
                            <p className="text-sm font-bold text-slate-900">
                              <span className="mr-1.5 rounded-md bg-slate-900 px-1.5 py-0.5 text-[11px] font-black text-white">
                                {line.quantity}x
                              </span>
                              {itemName}
                            </p>
                            <p className="text-xs text-slate-400">৳{line.unitPrice} each</p>
                          </div>
                        </div>

                        <div className="text-right">
                          <p className="text-sm font-black text-slate-900">৳{line.lineTotal}</p>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-black uppercase ${
                              st === "SERVED"
                                ? "bg-emerald-100 text-emerald-700"
                                : st === "SENT_TO_KITCHEN"
                                  ? "bg-orange-100 text-orange-700"
                                  : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            <Clock size={10} />
                            {st === "SERVED"
                              ? "Served"
                              : st === "SENT_TO_KITCHEN"
                                ? "Preparing in Kitchen"
                                : "Queued"}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between border-t border-slate-200 pt-4">
                  <span className="text-sm font-bold text-slate-600">Current Table Bill</span>
                  <span className="text-xl font-black text-slate-900">
                    ৳{Number(activeOrder.totalAmount || 0).toLocaleString()}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setViewMode("PRODUCTS")}
                  className="w-full rounded-2xl border-2 border-slate-900 bg-white py-3 text-xs font-black uppercase tracking-wider text-slate-900 hover:bg-slate-50 cursor-pointer"
                >
                  + Add More Products to Table {selectedTable}
                </button>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Floating Bottom Cart Bar */}
      {cartTotalItems > 0 && (
        <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white/95 p-4 shadow-[0_-10px_30px_rgba(0,0,0,0.08)] backdrop-blur-md">
          <div className="mx-auto flex max-w-4xl items-center justify-between gap-4">
            <div>
              <span className="text-[11px] font-bold uppercase text-slate-400">
                {cartTotalItems} product{cartTotalItems === 1 ? "" : "s"} selected · Table{" "}
                {selectedTable || "—"}
              </span>
              <div className="text-xl font-black text-slate-900">
                ৳{cartTotalAmount.toLocaleString()}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="flex items-center gap-2 rounded-2xl bg-orange-500 px-6 py-3.5 text-xs font-black uppercase tracking-wider text-white shadow-lg shadow-orange-500/25 hover:bg-orange-600 active:scale-95 cursor-pointer"
            >
              <ShoppingBag size={16} />
              Review & Send Order
            </button>
          </div>
        </div>
      )}

      {/* Checkout / Confirm QR Order Modal */}
      {isCartOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-sm p-0 sm:p-4">
          <div className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-white p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-lg font-black text-slate-900">
                  Confirm QR Order · Table {selectedTable}
                </h3>
                <p className="text-xs text-slate-500">
                  Your order will be sent straight to the kitchen (KDS).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsCartOpen(false)}
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            {/* Cart Items with Tiny Images */}
            <div className="mt-4 divide-y divide-slate-100 max-h-60 overflow-y-auto">
              {cart.map((item) => (
                <div key={item.productId} className="flex items-center justify-between gap-3 py-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <ProductTinyThumbnail
                      name={item.name}
                      imageUrl={item.imageUrl}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">{item.name}</p>
                      <p className="text-xs text-slate-400">
                        ৳{item.unitPrice} × {item.quantity}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-sm font-black text-slate-900">
                      ৳{(item.unitPrice * item.quantity).toFixed(2)}
                    </span>
                    <div className="flex items-center gap-2 rounded-xl bg-slate-100 p-1">
                      <button
                        type="button"
                        onClick={() =>
                          updateCartItem(
                            {
                              id: item.productId,
                              name: item.name,
                              price: item.unitPrice,
                              categoryName: "",
                              imageUrl: item.imageUrl,
                            },
                            -1,
                          )
                        }
                        className="rounded-lg bg-white p-1 text-slate-700"
                      >
                        <Minus size={12} />
                      </button>
                      <span className="w-4 text-center text-xs font-bold">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() =>
                          updateCartItem(
                            {
                              id: item.productId,
                              name: item.name,
                              price: item.unitPrice,
                              categoryName: "",
                              imageUrl: item.imageUrl,
                            },
                            1,
                          )
                        }
                        className="rounded-lg bg-white p-1 text-slate-700"
                      >
                        <Plus size={12} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Guest Info */}
            <div className="mt-4 grid grid-cols-2 gap-3 rounded-2xl bg-slate-50 p-3.5 border border-slate-100">
              <div>
                <label className="mb-1 flex items-center gap-1 text-[10px] font-bold uppercase text-slate-500">
                  <User size={11} /> Your Name (Optional)
                </label>
                <input
                  type="text"
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="Guest name"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-slate-900"
                />
              </div>
              <div>
                <label className="mb-1 flex items-center gap-1 text-[10px] font-bold uppercase text-slate-500">
                  <Phone size={11} /> Mobile No. (Optional)
                </label>
                <input
                  type="text"
                  value={guestPhone}
                  onChange={(e) => setGuestPhone(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-slate-900"
                />
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
              <span className="text-sm font-bold text-slate-600">Order Total</span>
              <span className="text-2xl font-black text-slate-900">
                ৳{cartTotalAmount.toLocaleString()}
              </span>
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={() => void handlePlaceQrOrder()}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-orange-500 py-4 text-xs font-black uppercase tracking-wider text-white shadow-lg shadow-orange-500/25 hover:bg-orange-600 disabled:opacity-50 cursor-pointer"
            >
              <Send size={16} />
              {submitting
                ? "Sending to Kitchen..."
                : `Send Order to Kitchen (Table ${selectedTable})`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function RestaurantQrMenuPage() {
  return (
    <React.Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 p-10 text-center text-sm font-semibold text-slate-400">
          Loading QR Digital Menu...
        </div>
      }
    >
      <QrMenuContent />
    </React.Suspense>
  );
}
