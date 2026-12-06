"use client";

import React, { useEffect, useState } from "react";
import PrintLayout from "@/components/ui/PrintLayout";
import { usePrintReferences } from "@/hooks/usePrintReferences";
import { printMoney, printQuantity, printLineAmount, printProductName, printPartyName } from "@/utils/print-document";
import { getRetailTransactionById } from "@/services/retail-pos/retail-transaction-service";
import { useParams } from "next/navigation";

// Helper function to format date like 'MMM dd, yyyy HH:mm'
const formatDateTime = (dateStr: string) => {
  return new Date(dateStr).toLocaleString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  });
};

export default function POSInvoicePrintPage() {
  const params = useParams();
  const id = params.id as string;
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const { lookups, loading: referencesLoading } = usePrintReferences(data);

  useEffect(() => {
    if (id) {
      getRetailTransactionById(id)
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
    <PrintLayout referencesLoading={referencesLoading} title="POS Receipt" documentNo={data.transactionNo}>
      <div className="flex justify-between mb-8">
        <div>
          <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-2">Customer</h3>
          <p className="font-bold text-slate-800 text-lg">{data.walkInCustomerName || (data.customerName && !/^\d+$/.test(String(data.customerName)) ? data.customerName : data.customerId || data.customer ? printPartyName(data, "customer", lookups) : "Walk-in Customer")}</p>
        </div>
        <div className="text-right">
          <div className="mb-2">
            <span className="text-sm font-bold text-slate-400 uppercase tracking-wider mr-4">Date</span>
            <span className="font-medium text-slate-800">{data.transactionDate ? formatDateTime(data.transactionDate) : "N/A"}</span>
          </div>
          <div>
            <span className="text-sm font-bold text-slate-400 uppercase tracking-wider mr-4">Cashier</span>
            <span className="font-medium text-slate-800">{data.cashierName || "System"}</span>
          </div>
          <div className="mt-2">
            <span className="text-sm font-bold text-slate-400 uppercase tracking-wider mr-4">Status</span>
            <span className="font-bold text-slate-800">{data.status}</span>
          </div>
        </div>
      </div>

      <table className="w-full text-left border-collapse mt-8">
        <thead>
          <tr className="border-b-2 border-slate-900">
            <th className="py-3 text-sm font-bold text-slate-500 uppercase tracking-wider">Product / Description</th>
            <th className="py-3 text-right text-sm font-bold text-slate-500 uppercase tracking-wider">Qty</th>
            <th className="py-3 text-right text-sm font-bold text-slate-500 uppercase tracking-wider">Price</th>
            <th className="py-3 text-right text-sm font-bold text-slate-500 uppercase tracking-wider">Total</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200">
          {data.details?.map((item: any, idx: number) => (
            <tr key={idx}>
              <td className="py-4 font-medium text-slate-900">
                {printProductName(item, lookups)}
                {item.variantSku ? <span className="text-xs text-slate-500 block">Variant: {item.variantSku}</span> : null}
                {item.serialNumbers?.length ? (
                  <span className="text-xs text-slate-500 block font-mono">SN: {item.serialNumbers.join(", ")}</span>
                ) : item.serialNo ? (
                  <span className="text-xs text-slate-500 block font-mono">SN: {item.serialNo}</span>
                ) : null}
              </td>
              <td className="py-4 text-right text-slate-700">{printQuantity(item.quantity)}</td>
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
            <span className="text-slate-900 font-bold">Total Paid</span>
            <span className="font-black text-slate-900">{printMoney(data.paidAmount ?? data.totalAmount ?? 0)}</span>
          </div>
        </div>
      </div>
    </PrintLayout>
  );
}
