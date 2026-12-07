"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, AlertCircle, Clock, Users } from "lucide-react";
import { restaurantSelectOptions } from "@/services/restaurant-pos/restaurant-service";
import { api } from "@/utils/api.service";
import { fetchWarehouseOptions } from "@/services/inventory/warehouse-service";
import {
  fetchRestaurantTables,
  createRestaurantTable,
  updateRestaurantTable,
  deleteRestaurantTable,
  seedDefaultTables,
} from "@/services/restaurant-pos/restaurant-table-service";
import type {
  RestaurantTableRecord,
  RestaurantTableStatus,
} from "@/types/restaurant-pos/restaurant-table";
import type { RestaurantPosSessionStatus } from "@/types/restaurant-pos/restaurant-session";
import RestaurantShiftDayBar from "@/components/restaurant-pos/RestaurantShiftDayBar";
import TableQrModal from "@/components/restaurant-pos/TableQrModal";

interface OutletOption {
  value: string;
  label: string;
  meta?: string;
}

const DEFAULT_SECTIONS = [
  "Main Dining",
  "Window",
  "Family Booth",
  "Outdoor Patio",
  "Rooftop",
  "AC Hall",
  "VIP Lounge",
];

function TablesLoading() {
  return (
    <div className="py-24 text-center">
      <RefreshCw size={28} className="mx-auto mb-3 animate-spin text-accent-blue" />
      <p className="text-sm font-semibold text-slate-500">Loading tables from database...</p>
    </div>
  );
}

function TablesContent() {
  const router = useRouter();
  const [tables, setTables] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function loadOutlets() {
      try {
        setLoadingOutlets(true);
        const options = await fetchWarehouseOptions();
        if (!cancelled) {
          setOutlets(options);

          // Check URL query param first, or localStorage, or default to first outlet
          const paramOutlet = searchParams.get("warehouseId");
          const savedOutlet = typeof window !== "undefined" ? localStorage.getItem("restaurant_pos_outlet") : null;

          let initialOutlet = "";
          if (paramOutlet && options.some((o) => o.value === paramOutlet)) {
            initialOutlet = paramOutlet;
          } else if (savedOutlet && options.some((o) => o.value === savedOutlet)) {
            initialOutlet = savedOutlet;
          } else if (options.length > 0) {
            initialOutlet = options[0].value;
          }

          setSelectedOutlet(initialOutlet);
        }
      } catch (err) {
        console.error("Failed to load outlets", err);
        if (!cancelled) setError("Failed to load restaurant outlets.");
      } finally {
        if (!cancelled) setLoadingOutlets(false);
      }
    };
    fetchOrdersAndTables();
  }, []);

  const handleTableClick = (table: any) => {
    // If there's an active order, open it. Otherwise, pass the table ID to start a new one.
    if (table.activeOrder) {
      router.push(`/restaurant-pos/terminal?orderId=${table.activeOrder.id}`);
    } else {
      router.push(`/restaurant-pos/terminal?table=${table.value}`);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "AVAILABLE":
        return "bg-emerald-50/70 border-emerald-200 hover:bg-emerald-100/70 hover:border-emerald-300 shadow-emerald-900/5";
      case "OCCUPIED":
        return "bg-rose-50/80 border-rose-200 hover:bg-rose-100/80 hover:border-rose-300 shadow-rose-900/5";
      case "RESERVED":
        return "bg-amber-50/80 border-amber-200 hover:bg-amber-100/80 hover:border-amber-300 shadow-amber-900/5";
      case "OUT_OF_SERVICE":
        return "bg-slate-100 border-slate-200 opacity-60 cursor-not-allowed";
      default:
        return "bg-slate-50 border-slate-200";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "AVAILABLE":
        return <CheckCircle2 size={16} className="text-emerald-600" />;
      case "OCCUPIED":
        return <AlertCircle size={16} className="text-rose-600" />;
      case "RESERVED":
        return <Clock size={16} className="text-amber-600" />;
      default:
        return null;
    }
  };

  const activeOutletObj = outlets.find((o) => o.value === selectedOutlet);

  return (
    <div className="min-h-screen bg-slate-50 p-8 font-sans">
      <div className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Floor Plan</h1>
        <p className="text-sm font-medium text-slate-500">Manage table seating and current orders.</p>
      </div>

      {/* Legend */}
      <div className="mb-8 flex gap-6 rounded-2xl bg-white p-4 shadow-sm border border-slate-100">
        <div className="flex items-center gap-2"><div className="h-3 w-3 rounded-full bg-emerald-500" /> <span className="text-xs font-semibold text-slate-600">Available</span></div>
        <div className="flex items-center gap-2"><div className="h-3 w-3 rounded-full bg-rose-500" /> <span className="text-xs font-semibold text-slate-600">Occupied</span></div>
        <div className="flex items-center gap-2"><div className="h-3 w-3 rounded-full bg-blue-500" /> <span className="text-xs font-semibold text-slate-600">Reserved</span></div>
      </div>

      {loading ? (
        <div className="py-20 text-center text-slate-400 font-medium">Loading tables...</div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
          {tables.map(table => (
            <button
              key={table.value}
              onClick={() => handleTableClick(table)}
              className={`relative flex h-32 flex-col items-center justify-center rounded-3xl border-2 transition-all duration-200 active:scale-95 ${getStatusColor(table.status)}`}
            >
              <div className="absolute right-4 top-4">
                {getStatusIcon(table.status)}
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                  Table Name / Label (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Window Corner or VIP Booth"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-accent-blue focus:ring-2 focus:ring-accent-blue/10"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                    Floor / Section
                  </label>
                  <input
                    list="section-options"
                    type="text"
                    placeholder="e.g. Main Dining"
                    value={formData.section}
                    onChange={(e) => setFormData({ ...formData, section: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-accent-blue focus:ring-2 focus:ring-accent-blue/10"
                  />
                  <datalist id="section-options">
                    {DEFAULT_SECTIONS.map((sec) => (
                      <option key={sec} value={sec} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                    Status
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        status: e.target.value as RestaurantTableStatus,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-accent-blue focus:ring-2 focus:ring-accent-blue/10 bg-white"
                  >
                    <option value="AVAILABLE">Available</option>
                    <option value="RESERVED">Reserved</option>
                    <option value="OUT_OF_SERVICE">Out of Service</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                  Display Order
                </label>
                <input
                  type="number"
                  value={formData.displayOrder}
                  onChange={(e) => setFormData({ ...formData, displayOrder: Number(e.target.value) })}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-accent-blue focus:ring-2 focus:ring-accent-blue/10"
                />
              </div>

              <div className="mt-6 flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-xl px-4 py-2 text-xs font-bold uppercase text-slate-500 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="rounded-xl bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm hover:bg-blue-700 disabled:opacity-60"
                >
                  {isSaving ? "Saving..." : editingTable ? "Update Table" : "Save Table"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Modal: Table QR Code Standee */}
      <TableQrModal
        table={qrTable}
        outletId={selectedOutlet}
        outletName={activeOutletObj?.label || "Restaurant Outlet"}
        onClose={() => setQrTable(null)}
      />
    </div>
  );
}

export default function TablesPage() {
  return (
    <React.Suspense
      fallback={
        <div className="min-h-screen bg-slate-50/70 p-6 md:p-8 font-sans">
          <TablesLoading />
        </div>
      }
    >
      <TablesContent />
    </React.Suspense>
  );
}
