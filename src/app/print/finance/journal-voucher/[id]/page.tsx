"use client";

import React, { useEffect, useState } from "react";
import PrintLayout from "@/components/ui/PrintLayout";
import { usePrintReferences } from "@/hooks/usePrintReferences";
import { printMoney, printFinanceName } from "@/utils/print-document";
import { getJournalEntryById } from "@/services/finance/journal-entry-service";
import type { JournalEntryFormData } from "@/types/finance/journal";
import { useParams } from "next/navigation";

const formatDate = (dateStr: string) => {
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric"
  });
};

export default function JournalVoucherPrintPage() {
  const params = useParams();
  const id = params.id as string;
  const [data, setData] = useState<JournalEntryFormData | null>(null);
  const [loading, setLoading] = useState(true);
  const { lookups, loading: referencesLoading } = usePrintReferences(data);

  useEffect(() => {
    if (id) {
      getJournalEntryById(id)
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
    <PrintLayout referencesLoading={referencesLoading} title="Journal Voucher" documentNo={data.journalNo}>
      <div className="flex justify-between mb-8">
        <div>
          <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-2">Reference</h3>
          <p className="font-bold text-slate-800 text-lg">{data.referenceType || "N/A"}</p>
          <p className="font-medium text-slate-600">{data.referenceId || "N/A"}</p>
        </div>
        <div className="text-right">
          <div className="mb-2">
            <span className="text-sm font-bold text-slate-400 uppercase tracking-wider mr-4">Posting Date</span>
            <span className="font-medium text-slate-800">{data.postingDate ? formatDate(data.postingDate) : "N/A"}</span>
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
            <th className="py-3 text-sm font-bold text-slate-500 uppercase tracking-wider">Account</th>
            <th className="py-3 text-sm font-bold text-slate-500 uppercase tracking-wider">Cost Center</th>
            <th className="py-3 text-right text-sm font-bold text-slate-500 uppercase tracking-wider">Debit</th>
            <th className="py-3 text-right text-sm font-bold text-slate-500 uppercase tracking-wider">Credit</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200">
          {data.lines?.map((line: any, idx: number) => (
            <tr key={idx}>
              <td className="py-4 font-medium text-slate-900">{printFinanceName(line, "account", lookups)}</td>
              <td className="py-4 text-slate-700">{printFinanceName(line, "costCenter", lookups)}</td>
              <td className="py-4 text-right text-slate-700">{printMoney(line.debit ?? 0)}</td>
              <td className="py-4 text-right text-slate-700">{printMoney(line.credit ?? 0)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="mt-8 flex justify-end">
        <div className="w-64">
          <div className="flex justify-between py-2 border-b border-slate-200">
            <span className="text-slate-500 font-medium">Total Debit</span>
            <span className="font-bold text-slate-900">{printMoney(data.totalDebit ?? 0)}</span>
          </div>
          <div className="flex justify-between py-2 border-b-2 border-slate-900">
            <span className="text-slate-500 font-medium">Total Credit</span>
            <span className="font-bold text-slate-900">{printMoney(data.totalCredit ?? 0)}</span>
          </div>
        </div>
      </div>
    </PrintLayout>
  );
}
