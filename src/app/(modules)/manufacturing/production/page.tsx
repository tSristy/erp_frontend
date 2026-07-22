"use client";

import React, { useState, useEffect } from "react";
import { Check, Loader2, Factory } from "lucide-react";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Badge } from "@/components/ui/Badge";
import { getMockOrders, completeProduction, ManufacturingOrderFormData, fetchFinishedGoods } from "@/services/production/production-service";

export default function ProductionExecutionPage() {
  const [data, setData] = useState<ManufacturingOrderFormData[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<ManufacturingOrderFormData | null>(null);
  const [completeQty, setCompleteQty] = useState<number>(0);
  const [fgOptions, setFgOptions] = useState<{value: string, label: string}[]>([]);

  const loadData = () => {
    setData(getMockOrders().filter(o => o.status === "IN_PROGRESS"));
  };

  useEffect(() => {
    loadData();
    fetchFinishedGoods().then(setFgOptions);
  }, []);

  const handleComplete = () => {
    if (selectedOrder) {
      completeProduction(selectedOrder.id!, completeQty);
      setSelectedOrder(null);
      loadData();
    }
  };

  const columns: Column<ManufacturingOrderFormData>[] = [
    { header: "Order No", key: "orderNo", render: (record) => <span className="font-bold text-slate-900">{record.orderNo}</span> },
    { header: "Finished Good", key: "finishedGoodId", render: (record) => <span className="font-semibold text-indigo-700">{fgOptions.find(fg => fg.value === record.finishedGoodId)?.label || record.finishedGoodId}</span> },
    { header: "Planned Qty", key: "plannedQuantity", render: (record) => <span className="text-slate-600 font-medium">{record.plannedQuantity}</span> },
    { header: "Produced Qty", key: "producedQuantity", render: (record) => <span className="text-green-600 font-bold">{record.producedQuantity}</span> },
    { header: "Status", key: "status", render: (record) => <Badge variant="blue">{record.status}</Badge> },
    { 
      header: "Action", 
      key: "id", 
      render: (record) => (
        <button 
          onClick={() => { setSelectedOrder(record); setCompleteQty(record.plannedQuantity - record.producedQuantity); }}
          className="flex items-center gap-1 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 px-3 py-1.5 rounded-lg"
        >
          <Check size={14} /> Complete
        </button>
      ) 
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Production Floor Execution</h1>
          <p className="text-xs font-medium text-slate-500">Monitor active work orders and record completed production.</p>
        </div>
        <div className="p-3 bg-indigo-100 text-indigo-600 rounded-2xl"><Factory size={24} /></div>
      </div>

      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
        <h2 className="text-lg font-bold text-slate-800 mb-4">Active Production Runs</h2>
        {data.length === 0 ? (
          <div className="text-center py-10">
            <Loader2 className="animate-spin mx-auto text-slate-300 mb-3" size={32} />
            <p className="text-slate-500 font-medium">No active production orders on the floor.</p>
          </div>
        ) : (
          <DataTable
            columns={columns}
            data={data}
            currentPage={1}
            totalPages={1}
            onPageChange={() => {}}
            totalItems={data.length}
            itemsPerPage={10}
          />
        )}
      </div>

      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-2xl">
            <h3 className="mb-2 text-xl font-black text-slate-900">Complete Production</h3>
            <p className="text-sm font-medium text-slate-500 mb-6">Record produced quantity for {selectedOrder.orderNo}</p>
            
            <div className="mb-6">
              <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">Produced Quantity</label>
              <input 
                type="number"
                value={completeQty}
                onChange={(e) => setCompleteQty(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-lg font-bold outline-none focus:border-emerald-400 focus:ring-4 focus:ring-emerald-400/10"
              />
            </div>

            <div className="flex gap-3">
              <button 
                onClick={() => setSelectedOrder(null)}
                className="flex-1 rounded-xl bg-slate-100 py-3 font-bold text-slate-600 hover:bg-slate-200 transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={handleComplete}
                className="flex-1 rounded-xl bg-emerald-600 py-3 font-bold text-white hover:bg-emerald-700 shadow-lg shadow-emerald-600/20 transition-all"
              >
                Confirm Completion
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
