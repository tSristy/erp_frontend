"use client";

import React, { useEffect, useState, useCallback } from "react";
import { Check, Clock, ChefHat, RefreshCw, User, UtensilsCrossed } from "lucide-react";
import { api } from "@/utils/api.service";

interface KotItem {
  id: number;
  productId?: number;
  productName?: string;
  quantity: number;
  unitPrice?: number;
  lineTotal?: number;
  status?: string;
}

interface KotTicket {
  id: number;
  kotNumber: string;
  sentTime?: string;
  status: string;
  orderId: number;
  orderNo?: string;
  tableNumber?: string;
  orderType?: string;
  waiterName?: string;
  details: KotItem[];
}

export default function KitchenDisplaySystemPage() {
  const [kots, setKots] = useState<KotTicket[]>([]);
  const [loading, setLoading] = useState(false);
  const [servingId, setServingId] = useState<number | null>(null);

  const loadKots = useCallback(async () => {
    try {
      const response = await api.get("/api/v1/pos/restaurant/kots/pending");
      if (response.success && Array.isArray(response.data)) {
        // Ensure deduplication by kotNumber (or id) to prevent duplicate boxes
        const uniqueMap = new Map<string, KotTicket>();
        for (const item of response.data) {
          if (item) {
            const key = item.kotNumber ? String(item.kotNumber).trim() : String(item.id);
            if (!uniqueMap.has(key)) {
              uniqueMap.set(key, item);
            }
          }
        }
        setKots(Array.from(uniqueMap.values()));
      }
    } catch (e) {
      console.error("Failed to load KOTs", e);
    }
  }, []);

  useEffect(() => {
    void loadKots();
    // Real-time polling every 3 seconds
    const interval = setInterval(() => {
      void loadKots();
    }, 3000);
    return () => clearInterval(interval);
  }, [loadKots]);

  const handleMarkAsServed = async (kotId: number) => {
    try {
      setServingId(kotId);
      // Optimistic UI update: remove served ticket immediately
      setKots((prev) => prev.filter((k) => k.id !== kotId));
      await api.post(`/api/v1/pos/restaurant/kots/${kotId}/serve`);
    } catch (e) {
      console.error("Failed to mark KOT as served", e);
      void loadKots();
    } finally {
      setServingId(null);
    }
  };

  const getTableTitle = (kot: KotTicket) => {
    if (kot.tableNumber && kot.tableNumber.trim()) {
      const t = kot.tableNumber.trim();
      return t.startsWith("T") ? t : `Table ${t}`;
    }
    if (kot.orderType === "TAKE_AWAY") return "Takeaway";
    if (kot.orderType === "DELIVERY") return "Delivery";
    return "Dining";
  };

  const formatElapsedTime = (timeStr?: string) => {
    if (!timeStr) return "Just now";
    try {
      const d = new Date(timeStr);
      return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    } catch {
      return timeStr;
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 p-6 font-sans text-slate-100">
      {/* Header Bar */}
      <div className="mb-6 flex items-center justify-between border-b border-slate-800 pb-4">
        <div className="flex items-center gap-3">
          <div className="rounded-2xl bg-orange-500 p-2.5 text-white shadow-lg shadow-orange-500/20">
            <ChefHat size={26} />
          </div>
          <div>
            <h1 className="text-xl font-black tracking-tight text-white">Kitchen Display System (KDS)</h1>
            <p className="text-xs font-semibold text-slate-400">
              Live kitchen tickets &middot; {kots.length} ticket{kots.length === 1 ? "" : "s"} active
            </p>
          </div>
        </div>

        <button
          onClick={() => {
            setLoading(true);
            void loadKots().finally(() => setLoading(false));
          }}
          title="Refresh tickets"
          className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-4 py-2 text-xs font-bold text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
        >
          <RefreshCw size={14} className={loading ? "animate-spin text-orange-500" : ""} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Tickets Grid or Empty State */}
      {kots.length === 0 ? (
        <div className="flex h-[65vh] flex-col items-center justify-center text-slate-600">
          <div className="rounded-full bg-slate-900 p-6 mb-4 border border-slate-800">
            <UtensilsCrossed size={52} className="opacity-30 text-slate-400" />
          </div>
          <h2 className="text-xl font-black text-slate-400">Kitchen is all clear!</h2>
          <p className="text-xs text-slate-500 mt-1 font-medium">New tickets punched in the terminal will appear here live.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {kots.map((kot) => (
            <div
              key={kot.id}
              className="flex flex-col rounded-3xl bg-white text-slate-900 shadow-2xl shadow-black/40 overflow-hidden border border-slate-200/80 transition-all"
            >
              {/* Ticket Top Header */}
              <div className="bg-orange-50/90 p-5 border-b border-orange-100/80 flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="rounded-full bg-orange-600 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-white">
                      {kot.kotNumber || `KOT #${kot.id}`}
                    </span>
                    {kot.orderNo && (
                      <span className="text-[10px] font-bold text-slate-500">
                        #{kot.orderNo}
                      </span>
                    )}
                  </div>
                  <h3 className="text-2xl font-black text-slate-900 tracking-tight leading-tight">
                    {getTableTitle(kot)}
                  </h3>
                  {kot.waiterName && (
                    <div className="mt-1 flex items-center gap-1 text-[11px] font-bold text-slate-600">
                      <User size={12} className="text-orange-600" />
                      <span>Server: {kot.waiterName}</span>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-orange-600 shadow-xs border border-orange-100">
                  <Clock size={13} />
                  <span className="text-xs font-black">{formatElapsedTime(kot.sentTime)}</span>
                </div>
              </div>

              {/* Ticket Items List */}
              <div className="flex-1 p-5 bg-yellow-50/20">
                <ul className="space-y-3.5">
                  {(kot.details || []).map((detail, dIdx) => (
                    <li
                      key={detail.id || dIdx}
                      className="flex items-start gap-3 border-b border-slate-100/80 pb-3 last:border-0 last:pb-0"
                    >
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white font-black text-xs shadow-xs">
                        {detail.quantity}x
                      </div>
                      <div className="pt-0.5 flex-1 min-w-0">
                        <span className="font-black text-slate-800 text-base leading-snug block">
                          {detail.productName || (detail as any).product || `Item #${detail.productId || detail.id}`}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Action Button */}
              <div className="p-4 bg-white border-t border-slate-100">
                <button
                  onClick={() => handleMarkAsServed(kot.id)}
                  disabled={servingId === kot.id}
                  className="group flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 py-3.5 text-xs font-black uppercase tracking-wider text-white shadow-md shadow-emerald-500/20 transition-all hover:bg-emerald-600 active:scale-[0.98] disabled:opacity-50"
                >
                  <Check
                    size={18}
                    strokeWidth={3}
                    className="transition-transform group-hover:scale-125 group-active:scale-95"
                  />
                  <span>{servingId === kot.id ? "Preparing..." : "Mark as Prepared / Served"}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
