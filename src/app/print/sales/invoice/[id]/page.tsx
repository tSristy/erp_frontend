"use client";

import React, { useEffect, useState } from "react";
import PrintLayout from "@/components/ui/PrintLayout";
import { usePrintReferences } from "@/hooks/usePrintReferences";
import { printMoney, printQuantity, printLineAmount, printProductName, printPartyName } from "@/utils/print-document";
import { getSalesInvoice } from "@/services/sales/sales-invoice-service";
import type { SalesInvoiceFormData } from "@/types/sales/sales-invoice";
import { useParams } from "next/navigation";

// Helper function to format date like 'MMM dd, yyyy'
const formatDate = (dateStr: string) => {
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric"
  });
};

export default function SalesInvoicePrintPage() {
  const params = useParams();
  const id = params.id as string;
  const [data, setData] = useState<SalesInvoiceFormData | null>(null);
  const [loading, setLoading] = useState(true);
  const { lookups, loading: referencesLoading } = usePrintReferences(data);

  useEffect(() => {
    if (id) {
      getSalesInvoice(id)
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
    <PrintLayout referencesLoading={referencesLoading} title={data.invoiceType === "CREDIT_MEMO" || data.invoiceType === "CREDIT MEMO" ? "Credit Memo" : "Sales Invoice"} documentNo={data.invoiceNo}>
      <div className="flex justify-between mb-8">
        <div>
          <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-2">Billed To</h3>
          <p className="font-bold text-slate-800 text-lg">{printPartyName(data, "customer", lookups)}</p>
        </div>
        <div className="text-right">
          <div className="mb-2">
            <span className="text-sm font-bold text-slate-400 uppercase tracking-wider mr-4">Invoice Date</span>
            <span className="font-medium text-slate-800">{data.invoiceDate ? formatDate(data.invoiceDate) : "N/A"}</span>
          </div>
          <div>
            <span className="text-sm font-bold text-slate-400 uppercase tracking-wider mr-4">Due Date</span>
            <span className="font-medium text-slate-800">{data.dueDate ? formatDate(data.dueDate) : "N/A"}</span>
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
            <th className="py-3 text-right text-sm font-bold text-slate-500 uppercase tracking-wider">Unit Price</th>
            <th className="py-3 text-right text-sm font-bold text-slate-500 uppercase tracking-wider">Total</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200">
          {data.details?.map((item: any, idx: number) => (
            <tr key={idx}>
              <td className="py-4 font-medium text-slate-900">{printProductName(item, lookups)}</td>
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
            <span className="text-slate-900 font-bold">Total</span>
            <span className="font-black text-slate-900">{printMoney(data.totalAmount ?? 0)}</span>
          </div>
        </div>
      </div>
    </PrintLayout>
  );
}
