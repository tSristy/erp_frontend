import React from "react";
import { FinancialStatementRowDto } from "@/services/finance/financial-statement-service";
import { FileText } from "lucide-react";
import { formatReportMoney } from "@/utils/finance/report-money";

interface FinancialStatementViewerProps {
  data: FinancialStatementRowDto[];
  loading: boolean;
  error?: string | null;
  currencyCode?: string;
}

export default function FinancialStatementViewer({ data, loading, error, currencyCode = "" }: FinancialStatementViewerProps) {
  const formatAmount = (amount: number) => formatReportMoney(amount, currencyCode);

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-600">
        {error}
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64 text-slate-400 text-sm font-medium">
        <div className="animate-pulse flex items-center gap-2">
          <div className="w-4 h-4 border border-slate-100 rounded-2xl bg-white shadow-sm animate-spin"></div>
          Generating statement...
        </div>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 py-24 bg-white/50">
        <FileText size={48} className="mb-4 text-slate-200" strokeWidth={1} />
        <h3 className="text-lg font-bold text-slate-700">No Statement Generated</h3>
        <p className="mt-1 text-sm font-medium text-slate-500">Select a fiscal period and click Generate</p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden mt-6">
      <div className="border-b border-slate-200 bg-slate-50 px-6 py-4">
        <div className="grid grid-cols-12 gap-4">
          <div className="col-span-9 text-xs font-bold uppercase tracking-wider text-slate-500">Particulars</div>
          <div className="col-span-3 text-right text-xs font-bold uppercase tracking-wider text-slate-500">Amount</div>
        </div>
      </div>
      <div className="flex flex-col">
        {data.map((row, index) => {
          return (
            <div 
              key={index} 
              className={`
                grid grid-cols-12 gap-4 px-6 py-3 transition-colors hover:bg-slate-50
                ${row.bottomLine ? 'border-b-2 border-slate-300' : 'border-b border-slate-100 last:border-0'}
                ${row.bold ? 'bg-slate-50/50' : ''}
              `}
            >
              <div 
                className={`col-span-9 text-sm text-slate-700 ${row.bold ? 'font-bold' : 'font-medium'}`}
                style={{ paddingLeft: `${(row.levelNo || 0) * 24}px` }}
              >
                {row.particulars}
              </div>
              <div className={`col-span-3 text-right text-sm ${row.bold ? 'font-bold text-slate-900' : 'text-slate-600'}`}>
                {row.amount !== null && row.amount !== undefined ? formatAmount(row.amount) : ''}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
