"use client";

import React, { useEffect, useState } from "react";
import PrintLayout from "@/components/ui/PrintLayout";
import { usePrintReferences } from "@/hooks/usePrintReferences";
import { printMoney, printPartyName } from "@/utils/print-document";
import { getPaymentVoucherById } from "@/services/finance/payment-voucher-service";
import { useParams } from "next/navigation";

const formatDate = (dateStr: string) => {
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric"
  });
};

export default function PaymentVoucherPrintPage() {
  const params = useParams();
  const id = params.id as string;
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const { lookups, loading: referencesLoading } = usePrintReferences(data);

  useEffect(() => {
    if (id) {
      getPaymentVoucherById(id)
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
    <PrintLayout referencesLoading={referencesLoading} title="Payment Voucher" documentNo={data.voucherNo || data.paymentNo || "VOUCHER"}>
      <div className="flex justify-between mb-8">
        <div>
          <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-2">Paid To</h3>
          <p className="font-bold text-slate-800 text-lg">{printPartyName(data, "payee", lookups)}</p>
          <div className="mt-4">
            <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-1">Payment Method</h3>
            <p className="font-medium text-slate-800">{data.paymentMethod || data.paymentMode || "N/A"}</p>
          </div>
        </div>
        <div className="text-right">
          <div className="mb-2">
            <span className="text-sm font-bold text-slate-400 uppercase tracking-wider mr-4">Date</span>
            <span className="font-medium text-slate-800">{data.paymentDate || data.voucherDate ? formatDate(data.paymentDate || data.voucherDate) : "N/A"}</span>
          </div>
          <div className="mt-2">
            <span className="text-sm font-bold text-slate-400 uppercase tracking-wider mr-4">Reference</span>
            <span className="font-bold text-slate-800">{data.referenceNo || data.reference || "N/A"}</span>
          </div>
        </div>
      </div>

      <div className="mt-8">
        <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">Description</h3>
        <p className="text-slate-700 whitespace-pre-wrap">{data.remarks || data.description || "No description provided."}</p>
      </div>

      <div className="mt-8 flex justify-end">
        <div className="w-64">
          <div className="flex justify-between py-3 border-b-2 border-slate-900 text-lg">
            <span className="text-slate-900 font-bold">Amount Paid</span>
            <span className="font-black text-slate-900">{printMoney(data.amount ?? data.totalAmount)}</span>
          </div>
        </div>
      </div>
      
      <div className="mt-32 flex justify-between px-8">
         <div className="border-t border-slate-400 pt-2 w-48 text-center text-sm font-bold text-slate-600">Prepared By</div>
         <div className="border-t border-slate-400 pt-2 w-48 text-center text-sm font-bold text-slate-600">Authorized Signatory</div>
         <div className="border-t border-slate-400 pt-2 w-48 text-center text-sm font-bold text-slate-600">Received By</div>
      </div>
    </PrintLayout>
  );
}
