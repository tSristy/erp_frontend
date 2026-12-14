import React from 'react';
import { LedgerRowDto } from '@/services/finance/report-service';
import { formatReportMoney } from '@/utils/finance/report-money';

interface LedgerTableProps {
  data: LedgerRowDto[];
  loading: boolean;
  title: string;
  currencyCode?: string;
}

export function LedgerTable({ data, loading, title, currencyCode = "" }: LedgerTableProps) {
  return (
    <div className="rounded-md border border-gray-200 bg-white shadow-sm overflow-hidden">
      <div className="bg-gray-50 px-4 py-3 border-b border-gray-200 font-semibold text-gray-700">
        {title}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
            <tr>
              <th className="px-4 py-3 w-[120px]">Date</th>
              <th className="px-4 py-3 w-[150px]">Reference</th>
              <th className="px-4 py-3">Description</th>
              <th className="px-4 py-3 text-right">Debit</th>
              <th className="px-4 py-3 text-right">Credit</th>
              <th className="px-4 py-3 text-right">Balance</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={6} className="text-center py-8 text-slate-500">Loading ledger data...</td></tr>
            ) : data.length === 0 ? (
              <tr><td colSpan={6} className="text-center py-8 text-slate-500">No data found</td></tr>
            ) : (
              data.map((row, index) => {
                const isOpeningOrClosing = index === 0 || index === data.length - 1;
                return (
                  <tr 
                    key={index} 
                    className={`hover:bg-slate-50/50 transition-colors ${isOpeningOrClosing ? 'bg-blue-50/30 font-medium' : ''}`}
                  >
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{row.date}</td>
                    <td className="px-4 py-3 text-slate-900 font-medium">
                      {row.reference ? row.reference.replace(/-null$/i, '') : '—'}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{row.description}</td>
                    <td className="px-4 py-3 text-right text-emerald-600/90">{formatReportMoney(row.debit, currencyCode)}</td>
                    <td className="px-4 py-3 text-right text-rose-600/90">{formatReportMoney(row.credit, currencyCode)}</td>
                    <td className={`px-4 py-3 text-right font-semibold ${row.balance < 0 ? 'text-rose-600' : 'text-slate-900'}`}>
                      {formatReportMoney(row.balance, currencyCode)}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
