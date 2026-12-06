"use client";

import React, { useEffect, useState } from "react";
import PrintLayout from "@/components/ui/PrintLayout";
import { usePrintReferences } from "@/hooks/usePrintReferences";
import { printQuantity, printProductName, printPartyName, printWarehouseName } from "@/utils/print-document";
import { getGoodsReceiptById } from "@/services/inventory/goods-receipt-service";
import { useParams } from "next/navigation";

// Helper function to format date like 'MMM dd, yyyy'
const formatDate = (dateStr: string) => {
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric"
  });
};

export default function GoodsReceiptPrintPage() {
  const params = useParams();
  const id = params.id as string;
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const { lookups, loading: referencesLoading } = usePrintReferences(data);

  useEffect(() => {
    if (id) {
      getGoodsReceiptById(id)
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
    <PrintLayout referencesLoading={referencesLoading} title="Goods Receipt Note" documentNo={data.grnNo || data.receiptNo}>
      <div className="flex justify-between mb-8">
        <div>
          <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-2">Supplier / Vendor</h3>
          <p className="font-bold text-slate-800 text-lg">{printPartyName(data, "vendor", lookups)}</p>
          <div className="mt-4">
            <span className="text-sm font-bold text-slate-400 uppercase tracking-wider mr-4">Warehouse</span>
            <span className="font-medium text-slate-800">{printWarehouseName(data, "warehouse", lookups)}</span>
          </div>
        </div>
        <div className="text-right">
          <div className="mb-2">
            <span className="text-sm font-bold text-slate-400 uppercase tracking-wider mr-4">Receipt Date</span>
            <span className="font-medium text-slate-800">{data.receiptDate ? formatDate(data.receiptDate) : "N/A"}</span>
          </div>
          <div>
            <span className="text-sm font-bold text-slate-400 uppercase tracking-wider mr-4">Status</span>
            <span className="font-bold text-slate-800">{data.status}</span>
          </div>
        </div>
      </div>

      <table className="w-full text-left border-collapse mt-8">
        <thead>
          <tr className="border-b-2 border-slate-900">
            <th className="py-3 text-sm font-bold text-slate-500 uppercase tracking-wider">Product / Description</th>
            <th className="py-3 text-sm font-bold text-slate-500 uppercase tracking-wider">Location</th>
            <th className="py-3 text-right text-sm font-bold text-slate-500 uppercase tracking-wider">Received Qty</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200">
          {data.details?.map((item: any, idx: number) => (
            <tr key={idx}>
              <td className="py-4 font-medium text-slate-900">{printProductName(item, lookups)}</td>
              <td className="py-4 text-slate-700">{item.locationName || "—"}</td>
              <td className="py-4 text-right font-bold text-slate-900">{printQuantity(item.quantity)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </PrintLayout>
  );
}
