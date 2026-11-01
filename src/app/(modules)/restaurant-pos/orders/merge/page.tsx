"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Undo2, ArrowDownToLine, ArrowRight } from "lucide-react";
import { restaurantSelectOptions, findRestaurantFormData, mergeRestaurantOrders } from "@/services/restaurant-pos/restaurant-service";
import type { RestaurantOrderFormData } from "@/types/restaurant-pos/restaurant";

export default function MergeTablesPage() {
  const router = useRouter();
  const [targetId, setTargetId] = useState("");
  const [sourceId, setSourceId] = useState("");

  const [targetOrder, setTargetOrder] = useState<RestaurantOrderFormData | null>(null);
  const [sourceOrder, setSourceOrder] = useState<RestaurantOrderFormData | null>(null);

  const handleTargetChange = (id: string) => {
    setTargetId(id);
    setTargetOrder(id ? findRestaurantFormData(id) : null);
  };

  const handleSourceChange = (id: string) => {
    setSourceId(id);
    setSourceOrder(id ? findRestaurantFormData(id) : null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetId || !sourceId || targetId === sourceId) return;
    
    mergeRestaurantOrders(targetId, sourceId);
    router.push("/restaurant-pos/orders");
  };

  const isSameOrder = Boolean(targetId && sourceId && targetId === sourceId);

  return (
    <form onSubmit={handleSubmit} className="min-h-screen bg-white px-10 pb-36 font-sans">
      <div className="sticky left-0 right-0 top-0 z-10 mx-auto flex items-center justify-between bg-white py-10">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Merge Tables</h1>
          <p className="text-xs font-medium text-slate-500">Combine all items from a source table into a target table.</p>
        </div>
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => router.back()} className="flex items-center gap-2 rounded-lg px-5 py-2 text-xs font-bold uppercase text-slate-500 hover:bg-slate-50">
            <Undo2 size={16} /> Back
          </button>
          <button type="submit" disabled={!targetId || !sourceId || isSameOrder} className="flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2 text-xs font-bold uppercase text-white hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed">
            <ArrowDownToLine size={16} /> Merge Tables
          </button>
        </div>
      </div>

      <div className="mx-auto max-w-4xl">
        {isSameOrder && (
          <div className="mb-6 rounded-lg bg-red-50 p-4 text-sm font-semibold text-red-600 border border-red-100">
            Target and Source tables cannot be the same.
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
          {/* Target Table */}
          <div className="rounded-2xl border border-indigo-100 bg-white shadow-sm overflow-hidden">
             <div className="bg-indigo-50 p-6 border-b border-indigo-100">
                <h3 className="mb-4 text-sm font-bold uppercase tracking-tight text-indigo-900">Target Table</h3>
                <select value={targetId} onChange={(e) => handleTargetChange(e.target.value)} className="w-full rounded-xl border border-indigo-200 px-4 py-3 text-sm focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 outline-none">
                  <option value="">Select Target Table...</option>
                  {restaurantSelectOptions.referenceOrders.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
             </div>
             {targetOrder && (
                <div className="p-6 bg-white space-y-3">
                   <p className="text-xs font-bold uppercase text-slate-400 mb-2">Current Items</p>
                   {targetOrder.details.map((d, i) => (
                     <div key={i} className="flex justify-between text-sm py-2 border-b border-slate-50 last:border-0">
                       <span className="font-medium text-slate-700">{restaurantSelectOptions.products.find(p => p.value === d.product)?.label || "Item"} x{d.quantity}</span>
                       <span className="font-bold text-slate-900">{d.lineTotal}</span>
                     </div>
                   ))}
                   <div className="pt-4 mt-4 border-t border-slate-100 flex justify-between items-center">
                     <span className="text-sm font-bold text-slate-500 uppercase">Target Total</span>
                     <span className="text-xl font-black text-indigo-600">{targetOrder.totalAmount}</span>
                   </div>
                </div>
             )}
          </div>

          {/* Source Table */}
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden opacity-90 relative">
             <div className="absolute -left-6 top-1/2 -translate-y-1/2 bg-white rounded-full p-2 shadow-sm border border-slate-100 z-10 hidden md:block">
                <ArrowRight className="text-slate-400" size={24} />
             </div>
             <div className="bg-slate-50 p-6 border-b border-slate-200">
                <h3 className="mb-4 text-sm font-bold uppercase tracking-tight text-slate-700">Source Table <span className="text-[10px] text-red-500 ml-2">(Will be cancelled)</span></h3>
                <select value={sourceId} onChange={(e) => handleSourceChange(e.target.value)} className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:border-slate-500 focus:ring-1 focus:ring-slate-500 outline-none">
                  <option value="">Select Source Table...</option>
                  {restaurantSelectOptions.referenceOrders.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
             </div>
             {sourceOrder && (
                <div className="p-6 bg-white space-y-3">
                   <p className="text-xs font-bold uppercase text-slate-400 mb-2">Items to move</p>
                   {sourceOrder.details.map((d, i) => (
                     <div key={i} className="flex justify-between text-sm py-2 border-b border-slate-50 last:border-0">
                       <span className="font-medium text-slate-500 line-through">{restaurantSelectOptions.products.find(p => p.value === d.product)?.label || "Item"} x{d.quantity}</span>
                       <span className="font-bold text-slate-400 line-through">{d.lineTotal}</span>
                     </div>
                   ))}
                   <div className="pt-4 mt-4 border-t border-slate-100 flex justify-between items-center opacity-50">
                     <span className="text-sm font-bold text-slate-500 uppercase">Source Total</span>
                     <span className="text-xl font-black text-slate-600 line-through">{sourceOrder.totalAmount}</span>
                   </div>
                </div>
             )}
          </div>
        </div>

        {targetOrder && sourceOrder && !isSameOrder && (
           <div className="mt-8 p-6 bg-indigo-50 border border-indigo-100 rounded-2xl flex justify-between items-center">
              <div>
                <p className="text-sm font-bold text-indigo-900 uppercase">New Target Bill Total</p>
                <p className="text-xs text-indigo-600 font-medium mt-1">Sum of Target and Source</p>
              </div>
              <div className="text-3xl font-black text-indigo-700">
                {Number(targetOrder.totalAmount) + Number(sourceOrder.totalAmount)}
              </div>
           </div>
        )}
      </div>
    </form>
  );
}
