"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Undo2, Split, CheckSquare } from "lucide-react";
import { restaurantSelectOptions, findRestaurantFormData, splitRestaurantOrder } from "@/services/restaurant-pos/restaurant-service";
import type { RestaurantOrderFormData } from "@/types/restaurant-pos/restaurant";

export default function SplitBillPage() {
  const router = useRouter();
  const [sourceId, setSourceId] = useState("");
  const [sourceOrder, setSourceOrder] = useState<RestaurantOrderFormData | null>(null);
  const [selectedDetails, setSelectedDetails] = useState<Set<number>>(new Set());

  const handleSourceChange = (id: string) => {
    setSourceId(id);
    if (!id) {
      setSourceOrder(null);
      setSelectedDetails(new Set());
      return;
    }
    // Mock fetching the order
    const order = findRestaurantFormData(id);
    setSourceOrder(order);
    setSelectedDetails(new Set());
  };

  const toggleDetail = (id: number) => {
    const next = new Set(selectedDetails);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedDetails(next);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sourceOrder || selectedDetails.size === 0) return;
    
    splitRestaurantOrder(sourceId, Array.from(selectedDetails));
    router.push("/restaurant-pos/orders");
  };

  return (
    <form onSubmit={handleSubmit} className="min-h-screen bg-white px-10 pb-36 font-sans">
      <div className="sticky left-0 right-0 top-0 z-10 mx-auto flex items-center justify-between bg-white py-10">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Split Bill</h1>
          <p className="text-xs font-medium text-slate-500">Move selected items from an existing order to a new bill.</p>
        </div>
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => router.back()} className="flex items-center gap-2 rounded-lg px-5 py-2 text-xs font-bold uppercase text-slate-500 hover:bg-slate-50">
            <Undo2 size={16} /> Back
          </button>
          <button type="submit" disabled={!sourceOrder || selectedDetails.size === 0} className="flex items-center gap-2 rounded-lg bg-orange-500 px-5 py-2 text-xs font-bold uppercase text-white hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed">
            <Split size={16} /> Split Items
          </button>
        </div>
      </div>

      <div className="mx-auto max-w-3xl space-y-8">
        <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm">
          <h3 className="mb-6 text-sm font-bold uppercase tracking-tight text-slate-800">Select Order</h3>
          <select value={sourceId} onChange={(e) => handleSourceChange(e.target.value)} className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:border-orange-500 focus:ring-1 focus:ring-orange-500 outline-none">
            <option value="">Select an active order...</option>
            {restaurantSelectOptions.referenceOrders.map(o => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>

        {sourceOrder && (
          <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm">
            <h3 className="mb-6 text-sm font-bold uppercase tracking-tight text-slate-800">Select Items to Move</h3>
            <div className="space-y-3">
              {sourceOrder.details.map((detail, idx) => {
                const productName = restaurantSelectOptions.products.find(p => p.value === detail.product)?.label || "Item " + (idx + 1);
                const isSelected = selectedDetails.has(detail.id);
                return (
                  <div key={detail.id} onClick={() => toggleDetail(detail.id)} className={`flex items-center justify-between p-4 rounded-xl border cursor-pointer transition-all ${isSelected ? 'border-orange-500 bg-orange-50' : 'border-slate-100 bg-slate-50 hover:border-orange-200'}`}>
                    <div className="flex items-center gap-4">
                      <div className={`flex h-5 w-5 items-center justify-center rounded border ${isSelected ? 'border-orange-500 bg-orange-500 text-white' : 'border-slate-300 bg-white'}`}>
                        {isSelected && <CheckSquare size={14} />}
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-900">{productName}</p>
                        <p className="text-xs text-slate-500">Qty: {detail.quantity} • Unit Price: {detail.unitPrice}</p>
                      </div>
                    </div>
                    <div className="text-sm font-black text-slate-800">
                      {detail.lineTotal}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </form>
  );
}
