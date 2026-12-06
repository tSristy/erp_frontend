"use client";

import React, { useEffect, useState } from "react";
import PrintLayout from "@/components/ui/PrintLayout";
import { usePrintReferences } from "@/hooks/usePrintReferences";
import { printMoney, printQuantity, printLineAmount, printProductName, printPartyName, printWarehouseName } from "@/utils/print-document";
import { getSalesOrder } from "@/services/sales/sales-order-service";
import type { SalesOrderFormData } from "@/types/sales/sales-order";
import { useParams } from "next/navigation";

const formatDate = (dateStr: string) => {
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric"
  });
};

export default function SalesOrderPrintPage() {
  const params = useParams();
  const id = params.id as string;
  const [data, setData] = useState<SalesOrderFormData | null>(null);
  const [loading, setLoading] = useState(true);
  const { lookups, loading: referencesLoading } = usePrintReferences(data);

  useEffect(() => {
    if (id) {
      getSalesOrder(id)
        .then((res) => {
          setData(res);
          setLoading(false);
        })
        .catch((err) => {
          console.error(err);
          setLoading(false);
        });
    }
  }, [id]);

  if (loading) {
    return <div className="p-10 text-center">Loading document...</div>;
  }

  if (!data) {
    return <div className="p-10 text-center text-red-500">Document not found.</div>;
  }

  return (
    <PrintLayout referencesLoading={referencesLoading} title="Sales Order" documentNo={data.orderNo}>
      <div className="flex justify-between mb-8">
        <div>
          <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-2">Customer</h3>
          <p className="font-bold text-slate-800 text-lg">{printPartyName(data, "customer", lookups)}</p>
          <div className="mt-4">
            <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-1">Warehouse</h3>
            <p className="font-medium text-slate-800">{printWarehouseName(data, "warehouse", lookups)}</p>
          </div>
        </div>
        <div className="text-right">
          <div className="mb-2">
            <span className="text-sm font-bold text-slate-400 uppercase tracking-wider mr-4">Order Date</span>
            <span className="font-medium text-slate-800">{data.orderDate ? formatDate(data.orderDate) : "N/A"}</span>
          </div>
          <div className="mt-2">
            <span className="text-sm font-bold text-slate-400 uppercase tracking-wider mr-4">Status</span>
            <span className="font-bold text-slate-800">{data.status}</span>
          </div>
          <div className="mt-2">
            <span className="text-sm font-bold text-slate-400 uppercase tracking-wider mr-4">Order Type</span>
            <span className="font-medium text-slate-800">{data.orderType || "N/A"}</span>
          </div>
        </div>
      </div>

      <table className="w-full text-left border-collapse mt-8">
        <thead>
          <tr className="border-b-2 border-slate-900">
            <th className="py-3 text-sm font-bold text-slate-500 uppercase tracking-wider">Product</th>
            <th className="py-3 text-right text-sm font-bold text-slate-500 uppercase tracking-wider">Qty</th>
            <th className="py-3 text-right text-sm font-bold text-slate-500 uppercase tracking-wider">Shipped</th>
            <th className="py-3 text-right text-sm font-bold text-slate-500 uppercase tracking-wider">Unit Price</th>
            <th className="py-3 text-right text-sm font-bold text-slate-500 uppercase tracking-wider">Total</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200">
          {data.details?.map((item: any, idx: number) => (
            <tr key={idx}>
              <td className="py-4 font-medium text-slate-900">{printProductName(item, lookups)}</td>
              <td className="py-4 text-right text-slate-700">{printQuantity(item.quantity)}</td>
              <td className="py-4 text-right text-slate-700">{printQuantity(item.shippedQuantity ?? 0)}</td>
              <td className="py-4 text-right text-slate-700">{printMoney(item.unitPrice)}</td>
              <td className="py-4 text-right font-bold text-slate-900">{printLineAmount(item)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="mt-8 flex justify-end">
        <div className="w-64">
          <div className="flex justify-between py-2 border-b border-slate-200">
            <span className="text-slate-500 font-medium">Subtotal</span>
            <span className="font-bold text-slate-900">{printMoney(data.totalAmount ?? 0)}</span>
          </div>
          <div className="flex justify-between py-3 border-b-2 border-slate-900 text-lg">
            <span className="text-slate-900 font-bold">Total</span>
            <span className="font-black text-slate-900">{printMoney(data.totalAmount ?? 0)}</span>
          </div>
        </div>
      </div>
    </PrintLayout>
  );
}
