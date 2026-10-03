"use client";

import React, { useEffect, useState, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Plus, Minus, Send, Trash2, CreditCard } from "lucide-react";
import { restaurantSelectOptions, emptyRestaurantFormData } from "@/services/restaurant-pos/restaurant-service";
import type { RestaurantOrderFormData } from "@/types/restaurant-pos/restaurant";
import { api } from "@/utils/api.service";

export default function TerminalPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tableId = searchParams.get("table");
  const orderId = searchParams.get("orderId");

  const [order, setOrder] = useState<RestaurantOrderFormData | null>(null);
  const [activeCategory, setActiveCategory] = useState<string>("All");
  const [showSettlement, setShowSettlement] = useState(false);
  const [tenderedAmount, setTenderedAmount] = useState<string>("");

  const [products, setProducts] = useState<any[]>([]);

  useEffect(() => {
    const initData = async () => {
      try {
        const prodRes = await api.get("/api/v1/inventory/products");
        if (prodRes.success) {
          setProducts(prodRes.data || []);
        }

        if (orderId) {
          const ordRes = await api.get(`/api/v1/pos/restaurant/orders/${orderId}`);
          if (ordRes.success && ordRes.data) {
            setOrder(ordRes.data);
          } else {
            router.push("/restaurant-pos/tables");
          }
        } else if (tableId) {
          const newOrder = emptyRestaurantFormData();
          newOrder.tableNumber = tableId;
          newOrder.details = [];
          setOrder(newOrder);
        } else {
          router.push("/restaurant-pos/tables");
        }
      } catch (error) {
        console.error(error);
      }
    };
    initData();
  }, [tableId, orderId, router]);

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
    setOrder(prev => {
      if (!prev) return prev;
      const existingLineIndex = prev.details.findIndex(d => (d as any).productId === product.id);
      const newDetails = [...prev.details];
      
      if (existingLineIndex >= 0) {
        const line = newDetails[existingLineIndex];
        line.quantity += 1;
        line.lineTotal = line.quantity * line.unitPrice;
      } else {
        newDetails.push({
          id: Date.now() + Math.random(),
          productId: product.id,
          quantity: 1,
          unitPrice: product.price,
          lineTotal: product.price
        } as any);
      }

      return {
        ...prev,
        details: newDetails,
        totalAmount: newDetails.reduce((sum, d) => sum + d.lineTotal, 0)
      };
    });
  };

  const handleUpdateQty = (detailId: number, delta: number) => {
    if (!order) return;
    setOrder(prev => {
      if (!prev) return prev;
      let newDetails = prev.details.map(d => {
        if (d.id === detailId) {
          const newQ = Math.max(0, d.quantity + delta);
          return { ...d, quantity: newQ, lineTotal: newQ * d.unitPrice };
        }
        return d;
      });
      newDetails = newDetails.filter(d => d.quantity > 0);
      
      return {
        ...prev,
        details: newDetails,
        totalAmount: newDetails.reduce((sum, d) => sum + d.lineTotal, 0)
      };
    });
  };

  const handleSendToKitchen = async () => {
    if (!order) return;
    try {
      let currentOrder = order;
      if (!currentOrder.id) {
        const createRes = await api.post("/api/v1/pos/restaurant/orders", order);
        if (createRes.success) currentOrder = createRes.data;
        else return;
      }
      const unsentDetailIds = currentOrder.details
        .filter(d => !d.status || d.status === "PENDING")
        .map(d => d.id);
      if (unsentDetailIds.length > 0) {
        await api.post(`/api/v1/pos/restaurant/orders/${currentOrder.id}/kot`, unsentDetailIds);
      }
      router.push("/restaurant-pos/tables");
    } catch (error) {
      console.error(error);
    }
  };

  const handleSettlePayment = async () => {
    if (!order) return;
    const tendered = Number(tenderedAmount);
    if (tendered < order.totalAmount) {
      alert("Tendered amount is less than total!");
      return;
    }
    
    try {
      let currentOrder = order;
      if (!currentOrder.id) {
        const createRes = await api.post("/api/v1/pos/restaurant/orders", order);
        if (createRes.success) currentOrder = createRes.data;
        else return;
      }
      await api.post(`/api/v1/pos/restaurant/orders/${currentOrder.id}/settle`);
      setShowSettlement(false);
      router.push("/restaurant-pos/tables");
    } catch (error) {
      console.error(error);
    }
  };

  const getProductName = (val: string | number) => products.find(p => p.id === Number(val))?.name || val;
  const getTableName = (val: string) => restaurantSelectOptions.tables.find(t => t.value === val)?.label || val;

  if (!order) return <div className="p-10">Loading...</div>;

  return (
    <div className="flex h-screen w-full bg-slate-100 font-sans overflow-hidden">
      
      {/* Left Pane - Menu Grid */}
      <div className="flex-1 flex flex-col h-full bg-white">
        
        {/* Header */}
        <div className="flex items-center gap-4 border-b border-slate-100 p-4">
          <button onClick={() => router.push("/restaurant-pos/tables")} className="rounded-full p-2 hover:bg-slate-100 transition-colors">
            <ArrowLeft size={20} className="text-slate-600" />
          </button>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">Menu</h1>
            <p className="text-xs font-semibold text-slate-500">Punch items for {getTableName(order.tableNumber || "")}</p>
          </div>
        </div>

        {/* Categories */}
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
                  <span className="font-bold text-slate-800 leading-tight">{getProductName((d as any).productId)}</span>
                  <span className="font-bold text-slate-900">৳{d.lineTotal}</span>
                </div>
                <div className="flex items-center justify-between mt-2">
                  <span className="text-xs font-semibold text-slate-500">৳{d.unitPrice} each</span>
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
          <div className="flex justify-between items-center mb-6">
            <span className="text-sm font-bold text-slate-500">Total Amount</span>
            <span className="text-3xl font-black text-slate-900">৳{order.totalAmount}</span>
          </div>
          
          <div className="flex flex-col gap-3">
            <button 
              onClick={handleSendToKitchen}
              disabled={order.details.length === 0}
              className="group flex w-full items-center justify-center gap-2 rounded-2xl bg-orange-500 py-4 text-sm font-bold text-white transition-all hover:bg-orange-600 disabled:opacity-50 shadow-lg shadow-orange-500/20 active:scale-[0.98]"
            >
              <Send size={18} className="transition-transform group-hover:translate-x-1" />
              Send to Kitchen (KOT)
            </button>

            <button 
              disabled={order.details.length === 0}
              onClick={() => { setTenderedAmount(order.totalAmount.toString()); setShowSettlement(true); }}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 py-4 text-sm font-bold text-white transition-all hover:bg-slate-800 disabled:opacity-50 shadow-lg shadow-slate-900/20 active:scale-[0.98]"
            >
              <CreditCard size={18} />
              Settle Payment
            </button>
          </div>
        </div>

      </div>

      {/* Settlement Modal Overlay */}
      {showSettlement && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-2xl">
            <h2 className="mb-6 text-2xl font-black text-slate-900 text-center">Settle Bill</h2>
            
            <div className="mb-6 rounded-2xl bg-slate-50 p-6 text-center border border-slate-100">
              <span className="text-sm font-bold text-slate-500 uppercase tracking-wider block mb-1">Total Due</span>
              <span className="text-4xl font-black text-rose-600">৳{order.totalAmount}</span>
            </div>

            <div className="mb-8">
              <label className="mb-2 block text-sm font-bold text-slate-700">Tendered Cash Amount (৳)</label>
              <input 
                type="number" 
                value={tenderedAmount}
                onChange={(e) => setTenderedAmount(e.target.value)}
                className="w-full rounded-2xl border-2 border-slate-200 p-4 text-center text-2xl font-bold outline-none transition-all focus:border-slate-900 focus:ring-4 focus:ring-slate-900/10"
                autoFocus
              />
              <div className="mt-3 flex justify-between px-2 text-sm font-bold">
                <span className="text-slate-500">Change Due:</span>
                <span className="text-emerald-600">৳{Math.max(0, Number(tenderedAmount) - order.totalAmount)}</span>
              </div>
            </div>

            <div className="flex gap-4">
              <button 
                onClick={() => setShowSettlement(false)}
                className="flex-1 rounded-2xl bg-slate-100 py-4 text-sm font-bold text-slate-600 hover:bg-slate-200 transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={handleSettlePayment}
                className="flex-[2] rounded-2xl bg-emerald-500 py-4 text-sm font-bold text-white shadow-lg shadow-emerald-500/20 transition-all hover:bg-emerald-600 active:scale-[0.98]"
              >
                Confirm Payment
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
