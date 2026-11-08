"use client";

import React, { useMemo } from "react";
import { Coffee, DollarSign, LayoutGrid, ArrowRight, ChefHat } from "lucide-react";
import { useRouter } from "next/navigation";
import { getMockRestaurantOrders } from "@/services/restaurant-pos/restaurant-service";
import type { RestaurantOrderFormData } from "@/types/restaurant-pos/restaurant";

export default function RestaurantPosDashboard() {
  const router = useRouter();
  const { stats, recent } = useMemo(() => {
    const orders: RestaurantOrderFormData[] = getMockRestaurantOrders();
    const paid = orders.filter((o) => o.status === "PAID");
    const active = orders.filter(
      (o) => o.status === "NEW" || o.status === "KOT_SENT" || o.status === "SERVED",
    );
    const kds = orders.filter((o) => o.status === "KOT_SENT");

    const total = paid.reduce((sum, o) => sum + o.totalAmount, 0);

    return {
      stats: {
        totalRevenue: total,
        activeTables: active.length,
        ordersToday: orders.length,
        pendingKds: kds.length,
      },
      recent: orders.slice(-5).reverse(),
    };
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 p-10 font-sans">
      <div className="mb-10">
        <h1 className="text-3xl font-black tracking-tight text-slate-900">Restaurant Dashboard</h1>
        <p className="text-sm font-medium text-slate-500 mt-1">Real-time overview of your restaurant operations.</p>
      </div>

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
          </div>
        </div>
      </div>

    </div>
  );
}
