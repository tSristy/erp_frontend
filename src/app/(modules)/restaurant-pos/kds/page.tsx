"use client";

import React, { useEffect, useState } from "react";
import { Check, Clock, ChefHat } from "lucide-react";
import { getMockRestaurantOrders, saveRestaurantOrder, restaurantSelectOptions } from "@/services/restaurant-pos/restaurant-service";
import type { RestaurantOrderFormData } from "@/types/restaurant-pos/restaurant";
import { api } from "@/utils/api.service";

export default function KitchenDisplaySystemPage() {
  const [orders, setOrders] = useState<RestaurantOrderFormData[]>([]);

  const loadOrders = async () => {
    try {
      const response = await api.get("/api/v1/pos/restaurant/kots/pending");
      if (response.success) {
        setOrders(response.data || []);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadOrders();
    // Simulate real-time polling
    const interval = setInterval(loadOrders, 3000);
    return () => clearInterval(interval);
  }, []);

  const handleMarkAsServed = async (kot: any) => {
    try {
      await api.post(`/api/v1/pos/restaurant/kots/${kot.id}/serve`);
      loadOrders(); // Optimistic reload
    } catch (e) {
      console.error(e);
    }
  };

  const getTableName = (val: string) => restaurantSelectOptions.tables.find(t => t.value === val)?.label || "Takeaway";
  const getProductName = (val: string) => {
    // We can't rely just on static options since we added dynamic ones,
    // but for KDS simple label works if stored, or fetch from getMockRestaurantProducts
    const stored = localStorage.getItem("mockRestaurantProducts");
    if (stored) {
       const products = JSON.parse(stored);
       return products.find((p: any) => p.value === val)?.label || val;
    }
    return val;
  };

  return (
    <div className="min-h-screen bg-slate-900 p-6 font-sans">
      <div className="mb-6 flex items-center gap-3 border-b border-slate-800 pb-4">
        <div className="rounded-xl bg-orange-500 p-2 text-white">
          <ChefHat size={24} />
        </div>
        <div>
          <h1 className="text-xl font-bold tracking-tight text-white">Kitchen Display System</h1>
          <p className="text-xs font-medium text-slate-400">Live incoming orders</p>
        </div>
      </div>

      {orders.length === 0 ? (
        <div className="flex h-[60vh] flex-col items-center justify-center text-slate-600">
          <ChefHat size={64} className="mb-4 opacity-20" />
          <h2 className="text-xl font-bold">Kitchen is clear!</h2>
          <p className="text-sm mt-1">Waiting for incoming orders...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {orders.map((order, orderIdx) => (
            <div key={order.orderNo || order.id || orderIdx} className="flex flex-col rounded-2xl bg-white shadow-xl shadow-black/20 overflow-hidden">
              {/* Ticket Header */}
              <div className="bg-orange-50 p-4 border-b border-orange-100 flex items-center justify-between">
                <div>
                  <h3 className="text-2xl font-black text-orange-900 leading-none">{getTableName(order.tableNumber || "")}</h3>
                  <span className="text-xs font-bold uppercase tracking-widest text-orange-600 mt-1 block">{order.orderNo}</span>
                </div>
                <div className="flex items-center gap-1.5 text-orange-500 bg-white px-2 py-1 rounded-full shadow-sm">
                  <Clock size={14} />
                  <span className="text-xs font-bold">{new Date(order.sentTime).toLocaleTimeString()}</span>
                </div>
              </div>

              {/* Ticket Items */}
              <div className="flex-1 p-4 bg-yellow-50/30">
                <ul className="space-y-3">
                  {order.details.map((d, dIdx) => (
                    <li key={`${d.id}-${dIdx}`} className="flex items-start gap-3 border-b border-slate-100 pb-3 last:border-0 last:pb-0">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-white font-black text-sm">
                        {d.quantity}x
                      </div>
                      <div className="pt-1">
                        <span className="font-bold text-slate-800 text-lg leading-tight block">{getProductName(d.productId)}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Action */}
              <button
                onClick={() => handleMarkAsServed(order)}
                className="group flex w-full items-center justify-center gap-2 bg-emerald-500 py-4 text-sm font-bold text-white transition-all hover:bg-emerald-600 active:bg-emerald-700"
              >
                <Check size={18} strokeWidth={3} className="transition-transform group-hover:scale-125 group-active:scale-95" />
                Mark as Prepared / Served
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
