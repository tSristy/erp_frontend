"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Coffee, DollarSign, LayoutGrid, ArrowRight, ChefHat, Store, ChevronDown, QrCode } from "lucide-react";
import { useRouter } from "next/navigation";
import { getMockRestaurantOrders } from "@/services/restaurant-pos/restaurant-service";
import { fetchWarehouseOptions } from "@/services/inventory/warehouse-service";
import { api } from "@/utils/api.service";
import RestaurantShiftDayBar from "@/components/restaurant-pos/RestaurantShiftDayBar";
import type { RestaurantOrderFormData } from "@/types/restaurant-pos/restaurant";

export default function RestaurantPosDashboard() {
  const router = useRouter();
  const [outlets, setOutlets] = useState<{ value: string; label: string }[]>([]);
  const [selectedOutlet, setSelectedOutlet] = useState<string>("");
  const [orders, setOrders] = useState<RestaurantOrderFormData[]>([]);

  useEffect(() => {
    let cancelled = false;
    fetchWarehouseOptions()
      .then((list) => {
        if (cancelled) return;
        setOutlets(list);
        const saved = typeof window !== "undefined" ? localStorage.getItem("restaurant_pos_outlet") : null;
        if (saved && list.some((o) => o.value === saved)) {
          setSelectedOutlet(saved);
        } else if (list.length > 0) {
          setSelectedOutlet(list[0].value);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadOrders() {
      try {
        const whParam = selectedOutlet ? `?warehouseId=${encodeURIComponent(selectedOutlet)}` : "";
        const res = await api.get(`/api/v1/pos/restaurant/orders${whParam}`);
        if (!cancelled && res.success && Array.isArray(res.data)) {
          setOrders(res.data);
          return;
        }
      } catch {
        // fallback
      }
      if (!cancelled) {
        setOrders(getMockRestaurantOrders());
      }
    }
    void loadOrders();
    return () => {
      cancelled = true;
    };
  }, [selectedOutlet]);

  const { stats, recent } = useMemo(() => {
    const paid = orders.filter((o) => o.status === "PAID" && o.type !== "RETURN");
    const active = orders.filter(
      (o) => o.status === "NEW" || o.status === "KOT_SENT" || o.status === "SERVED",
    );
    const kds = orders.filter((o) => o.status === "KOT_SENT");

    const total = paid.reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);

    return {
      stats: {
        totalRevenue: total,
        activeTables: active.length,
        ordersToday: orders.length,
        pendingKds: kds.length,
      },
      recent: orders.slice(0, 6),
    };
  }, [orders]);

  const activeOutletLabel = outlets.find((o) => o.value === selectedOutlet)?.label || "Restaurant Outlet";

  return (
    <div className="min-h-screen bg-slate-50 p-10 font-sans">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-slate-900">Restaurant Dashboard</h1>
          <p className="text-sm font-medium text-slate-500 mt-1">
            Real-time overview, Business Day & Cashier Shift control for your restaurant operations.
          </p>
        </div>

        {outlets.length > 0 && (
          <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3.5 py-2 shadow-sm">
            <Store size={16} className="text-slate-400" />
            <span className="text-xs font-semibold text-slate-500">Outlet:</span>
            <div className="relative">
              <select
                value={selectedOutlet}
                onChange={(e) => {
                  setSelectedOutlet(e.target.value);
                  if (typeof window !== "undefined") {
                    localStorage.setItem("restaurant_pos_outlet", e.target.value);
                  }
                }}
                className="appearance-none bg-transparent pr-7 text-xs font-bold text-slate-800 outline-none cursor-pointer"
              >
                {outlets.map((outlet) => (
                  <option key={outlet.value} value={outlet.value}>
                    {outlet.label}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={14}
                className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 text-slate-400"
              />
            </div>
          </div>
        )}
      </div>

      {/* Day Open -> Shift Open -> Shift Close -> Day Close Control Bar */}
      <RestaurantShiftDayBar
        warehouseId={selectedOutlet}
        warehouseName={activeOutletLabel}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
        {/* Metric Cards */}
        <div className="rounded-3xl bg-white p-6 shadow-sm border border-slate-100 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-bold text-slate-500 uppercase tracking-wider">Total Revenue</span>
            <div className="p-2 bg-emerald-100 text-emerald-600 rounded-xl"><DollarSign size={20} /></div>
          </div>
          <div>
            <span className="text-4xl font-black text-slate-900">৳{stats.totalRevenue}</span>
            <div className="flex items-center gap-1 mt-2 text-sm font-bold text-slate-400">
              <span>From {stats.ordersToday} total orders</span>
            </div>
          </div>
        </div>

        <div className="rounded-3xl bg-white p-6 shadow-sm border border-slate-100 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-bold text-slate-500 uppercase tracking-wider">Active Tables</span>
            <div className="p-2 bg-blue-100 text-blue-600 rounded-xl"><LayoutGrid size={20} /></div>
          </div>
          <div>
            <span className="text-4xl font-black text-slate-900">{stats.activeTables}</span>
            <div className="flex items-center gap-1 mt-2 text-sm font-bold text-blue-500">
              <span>Currently seated</span>
            </div>
          </div>
        </div>

        <div className="rounded-3xl bg-white p-6 shadow-sm border border-slate-100 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-bold text-slate-500 uppercase tracking-wider">Pending KDS</span>
            <div className="p-2 bg-orange-100 text-orange-600 rounded-xl"><ChefHat size={20} /></div>
          </div>
          <div>
            <span className="text-4xl font-black text-slate-900">{stats.pendingKds}</span>
            <div className="flex items-center gap-1 mt-2 text-sm font-bold text-orange-500">
              <span>Tickets in kitchen</span>
            </div>
          </div>
        </div>

        <div className="rounded-3xl bg-slate-900 p-6 shadow-xl flex flex-col justify-between text-white">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-bold text-slate-400 uppercase tracking-wider">Quick Actions</span>
            <div className="p-2 bg-white/10 text-white rounded-xl"><Coffee size={20} /></div>
          </div>
          <div className="space-y-3">
            <button onClick={() => router.push("/restaurant-pos/tables")} className="w-full flex items-center justify-between bg-white/10 hover:bg-white/20 transition-colors px-4 py-3 rounded-xl font-bold text-sm">
              <span>View Floor Plan</span>
              <ArrowRight size={16} />
            </button>
            <button onClick={() => router.push("/restaurant-pos/reports")} className="w-full flex items-center justify-between bg-white/10 hover:bg-white/20 transition-colors px-4 py-3 rounded-xl font-bold text-sm">
              <span>POS Reports</span>
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 rounded-3xl bg-white p-8 shadow-sm border border-slate-100">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-bold text-slate-900">Recent Orders</h2>
          </div>
          <div className="space-y-4">
            {recent.length === 0 ? <p className="text-slate-500 text-sm">No recent orders.</p> : recent.map((t, idx) => (
              <div key={idx} className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 border border-slate-100">
                <div className="flex items-center gap-4">
                  <div className={`h-10 w-10 rounded-full flex items-center justify-center font-bold text-sm ${t.status === 'PAID' ? 'bg-emerald-100 text-emerald-700' : 'bg-orange-100 text-orange-700'}`}>
                    <Coffee size={16} />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900">{t.orderNo}</h3>
                    <p className="text-xs font-semibold text-slate-500">Table {t.tableNumber || "Takeaway"}</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="font-black text-slate-900">৳{t.totalAmount}</span>
                  <span className={`block text-xs font-semibold ${t.status === 'PAID' ? 'text-emerald-500' : 'text-orange-500'}`}>{t.status}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Secondary Info */}
        <div className="rounded-3xl bg-white p-8 shadow-sm border border-slate-100">
          <h2 className="text-lg font-bold mb-6 text-slate-900">Station Links</h2>
          <div className="space-y-4">
            <button onClick={() => router.push("/restaurant-pos/kds")} className="w-full flex items-center gap-4 bg-slate-50 hover:bg-slate-100 border border-slate-100 transition-colors p-4 rounded-2xl font-bold text-left">
              <div className="p-3 bg-orange-100 text-orange-600 rounded-xl"><ChefHat size={20} /></div>
              <div>
                <span className="block text-slate-900">Kitchen Display</span>
                <span className="text-xs font-semibold text-slate-500">View live KOTs</span>
              </div>
            </button>
            <button onClick={() => router.push("/restaurant-pos/items")} className="w-full flex items-center gap-4 bg-slate-50 hover:bg-slate-100 border border-slate-100 transition-colors p-4 rounded-2xl font-bold text-left">
              <div className="p-3 bg-blue-100 text-blue-600 rounded-xl"><Coffee size={20} /></div>
              <div>
                <span className="block text-slate-900">Menu Items</span>
                <span className="text-xs font-semibold text-slate-500">Manage products & prices</span>
              </div>
            </button>
            <button onClick={() => router.push(`/restaurant-pos/qr-menu?warehouseId=${encodeURIComponent(selectedOutlet)}`)} className="w-full flex items-center gap-4 bg-slate-50 hover:bg-slate-100 border border-slate-100 transition-colors p-4 rounded-2xl font-bold text-left">
              <div className="p-3 bg-emerald-100 text-emerald-600 rounded-xl"><QrCode size={20} /></div>
              <div>
                <span className="block text-slate-900">QR Table Ordering</span>
                <span className="text-xs font-semibold text-slate-500">Customer digital menu & live KOT status</span>
              </div>
            </button>
          </div>
        </div>
      </div>

    </div>
  );
}
