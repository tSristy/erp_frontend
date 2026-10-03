"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, AlertCircle, Clock, Users } from "lucide-react";
import { restaurantSelectOptions } from "@/services/restaurant-pos/restaurant-service";
import { api } from "@/utils/api.service";

export default function TablesPage() {
  const router = useRouter();
  const [tables, setTables] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchOrdersAndTables = async () => {
      try {
        const response = await api.get("/api/v1/pos/restaurant/orders");
        if (response.success) {
          const allOrders = response.data || [];
          const currentOrders = allOrders.filter((o: any) => o.status === "NEW" || o.status === "KOT_SENT" || o.status === "SERVED");
          
          const enrichedTables = restaurantSelectOptions.tables.map(table => {
            const order = currentOrders.find((o: any) => o.tableNumber === table.value);
            if (order) {
               return { ...table, status: "OCCUPIED", activeOrder: order };
            }
            return { ...table, status: "AVAILABLE", activeOrder: null };
          });
          
          setTables(enrichedTables);
        }
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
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
    switch(status) {
      case "AVAILABLE": return "bg-emerald-50 border-emerald-200 hover:bg-emerald-100 hover:border-emerald-300 shadow-emerald-900/5";
      case "OCCUPIED": return "bg-rose-50 border-rose-200 hover:bg-rose-100 hover:border-rose-300 shadow-rose-900/5";
      case "RESERVED": return "bg-blue-50 border-blue-200 hover:bg-blue-100 hover:border-blue-300 shadow-blue-900/5";
      default: return "bg-slate-50 border-slate-200";
    }
  };

  const getStatusIcon = (status: string) => {
    switch(status) {
      case "AVAILABLE": return <CheckCircle2 size={16} className="text-emerald-600" />;
      case "OCCUPIED": return <AlertCircle size={16} className="text-rose-600" />;
      case "RESERVED": return <Clock size={16} className="text-blue-600" />;
      default: return null;
    }
  };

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
              <div className="text-lg font-bold text-slate-800">{table.label.split(" ")[0]} {table.label.split(" ")[1]}</div>
              <div className="text-xs font-semibold text-slate-500 mt-1">{table.label.split("(")[1]?.replace(")", "") || ""}</div>
              
              <div className="absolute bottom-4 flex items-center gap-1.5 text-slate-400">
                <Users size={14} />
                <span className="text-xs font-bold">{table.seats}</span>
              </div>

              {table.activeOrder && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-slate-900 px-3 py-1 text-[10px] font-bold text-white shadow-md">
                  ৳{table.activeOrder.totalAmount}
                </div>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
