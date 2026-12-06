"use client";

import React, { useEffect, useState } from "react";
import PrintLayout from "@/components/ui/PrintLayout";
import { usePrintReferences } from "@/hooks/usePrintReferences";
import { printQuantity, printProductName, printPartyName } from "@/utils/print-document";
import { getDelivery } from "@/services/sales/delivery-service";
import { useParams } from "next/navigation";

// Helper function to format date like 'MMM dd, yyyy'
const formatDate = (dateStr: string) => {
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric"
  });
};

export default function DeliveryNotePrintPage() {
  const params = useParams();
  const id = params.id as string;
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const { lookups, loading: referencesLoading } = usePrintReferences(data);

  useEffect(() => {
    if (id) {
      getDelivery(id)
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
    <PrintLayout referencesLoading={referencesLoading} title="Delivery Note" documentNo={data.deliveryNo}>
      <div className="flex justify-between mb-8">
        <div>
          <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-2">Deliver To</h3>
          <p className="font-bold text-slate-800 text-lg">{printPartyName(data, "customer", lookups)}</p>
          {data.shippingAddress && (
            <p className="text-slate-600 mt-2 max-w-sm">{data.shippingAddress}</p>
          )}
        </div>
        <div className="text-right">
          <div className="mb-2">
            <span className="text-sm font-bold text-slate-400 uppercase tracking-wider mr-4">Delivery Date</span>
            <span className="font-medium text-slate-800">{data.deliveryDate ? formatDate(data.deliveryDate) : "N/A"}</span>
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
            <th className="py-3 text-right text-sm font-bold text-slate-500 uppercase tracking-wider">Qty Delivered</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200">
          {data.details?.map((item: any, idx: number) => (
            <tr key={idx}>
              <td className="py-4 font-medium text-slate-900">{printProductName(item, lookups)}</td>
              <td className="py-4 text-right font-bold text-slate-900">{printQuantity(item.quantity)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      
      <div className="mt-24 flex justify-between border-t border-slate-200 pt-8">
        <div className="w-64 text-center">
          <div className="border-b border-slate-400 mb-2 h-10"></div>
          <p className="text-sm text-slate-500 font-bold uppercase tracking-wider">Received By (Signature)</p>
        </div>
        <div className="w-64 text-center">
          <div className="border-b border-slate-400 mb-2 h-10"></div>
          <p className="text-sm text-slate-500 font-bold uppercase tracking-wider">Date Received</p>
        </div>
      </div>
    </PrintLayout>
  );
}
