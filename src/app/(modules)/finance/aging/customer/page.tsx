"use client";

import React, { useEffect, useState } from "react";
import { getCustomerAging } from "@/services/finance/aging-service";

export default function CustomerAgingPage() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const agingData = await getCustomerAging();
      setData(agingData);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const totalBalance = data.reduce((sum, row) => sum + row.totalBalance, 0);

  return (
    <div className="min-h-screen bg-slate-50/50 p-10 font-sans">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              Customer Aging Report
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Outstanding receivables grouped by overdue days.
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-6 py-4">Customer</th>
                  <th className="px-6 py-4 text-right">Current</th>
                  <th className="px-6 py-4 text-right">0-30 Days</th>
                  <th className="px-6 py-4 text-right">31-60 Days</th>
                  <th className="px-6 py-4 text-right">61-90 Days</th>
                  <th className="px-6 py-4 text-right">Over 90 Days</th>
                  <th className="px-6 py-4 text-right text-slate-900 font-bold">Total Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center text-slate-400">Loading data...</td>
                  </tr>
                ) : data.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center text-slate-400">No overdue balances found.</td>
                  </tr>
                ) : (
                  data.map((row) => (
                    <tr key={row.partnerId} className="hover:bg-slate-50/50">
                      <td className="px-6 py-4 font-medium text-slate-900">{row.partnerName}</td>
                      <td className="px-6 py-4 text-right">{row.currentBalance?.toFixed(2) || '0.00'}</td>
                      <td className="px-6 py-4 text-right">{row.days30?.toFixed(2) || '0.00'}</td>
                      <td className="px-6 py-4 text-right">{row.days60?.toFixed(2) || '0.00'}</td>
                      <td className="px-6 py-4 text-right">{row.days90?.toFixed(2) || '0.00'}</td>
                      <td className="px-6 py-4 text-right text-red-500">{row.daysOver90?.toFixed(2) || '0.00'}</td>
                      <td className="px-6 py-4 text-right font-bold text-slate-900">{row.totalBalance?.toFixed(2) || '0.00'}</td>
                    </tr>
                  ))
                )}
              </tbody>
              {!loading && data.length > 0 && (
                  <tfoot className="bg-slate-50/80 border-t border-slate-200">
                      <tr>
                          <td className="px-6 py-4 font-bold text-slate-900">Totals</td>
                          <td className="px-6 py-4 text-right font-bold">{data.reduce((sum, row) => sum + row.currentBalance, 0).toFixed(2)}</td>
                          <td className="px-6 py-4 text-right font-bold">{data.reduce((sum, row) => sum + row.days30, 0).toFixed(2)}</td>
                          <td className="px-6 py-4 text-right font-bold">{data.reduce((sum, row) => sum + row.days60, 0).toFixed(2)}</td>
                          <td className="px-6 py-4 text-right font-bold">{data.reduce((sum, row) => sum + row.days90, 0).toFixed(2)}</td>
                          <td className="px-6 py-4 text-right font-bold text-red-600">{data.reduce((sum, row) => sum + row.daysOver90, 0).toFixed(2)}</td>
                          <td className="px-6 py-4 text-right font-bold text-slate-900 text-lg">{totalBalance.toFixed(2)}</td>
                      </tr>
                  </tfoot>
              )}
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
