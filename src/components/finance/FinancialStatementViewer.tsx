"use client";

import React, { useState, useEffect } from "react";
import { generateFinancialStatement, ReportType, FinancialStatementRowDto } from "@/services/finance/financial-statement-service";
import { api } from "@/utils/api.service";
import { Search, FileText, Printer, Download } from "lucide-react";

interface FinancialStatementViewerProps {
  reportType: ReportType;
  title: string;
  description: string;
}

export default function FinancialStatementViewer({ reportType, title, description }: FinancialStatementViewerProps) {
  const [periods, setPeriods] = useState<any[]>([]);
  const [selectedPeriod, setSelectedPeriod] = useState<string>("");
  const [data, setData] = useState<FinancialStatementRowDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Fetch fiscal years and extract periods
    api.get("/api/finance/fiscal-years").then((res) => {
      if (res.success && res.data) {
        const years = Array.isArray(res.data) ? res.data : res.data.content || [];
        // Flatten all periods from active years (or all years)
        const allPeriods = years
          .filter((y: any) => y.active) // Optionally only active years
          .flatMap((y: any) => y.lines || []);
        
        setPeriods(allPeriods);
        if (allPeriods.length > 0) {
          // Select the most recent active period or just the first one
          const active = allPeriods.find((p: any) => p.status === 'OPEN' || p.isActive);
          setSelectedPeriod(active ? active.id.toString() : allPeriods[0].id.toString());
        }
      }
    });
  }, []);

  const handleGenerate = async () => {
    if (!selectedPeriod) {
      setError("Please select a fiscal period");
      return;
    }
    
    setLoading(true);
    setError(null);
    setData([]);

    try {
      const result = await generateFinancialStatement(reportType, selectedPeriod);
      // Filter out non-visible rows
      setData(result.filter(r => r.visible !== false));
    } catch (err: any) {
      setError(err.message || "Failed to generate report");
    } finally {
      setLoading(false);
    }
  };

  const formatAmount = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  };

  return (
    <div className="min-h-screen bg-slate-50 p-8 font-sans">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
            <p className="mt-1 text-sm font-medium text-slate-500">{description}</p>
          </div>
          <div className="flex items-center gap-3">
            <button className="flex items-center gap-2 rounded-xl bg-white border border-slate-200 px-4 py-2 text-sm font-bold text-slate-700 shadow-sm hover:bg-slate-50 transition-colors">
              <Printer size={16} /> Print
            </button>
            <button className="flex items-center gap-2 rounded-xl bg-white border border-slate-200 px-4 py-2 text-sm font-bold text-slate-700 shadow-sm hover:bg-slate-50 transition-colors">
              <Download size={16} /> Export
            </button>
          </div>
        </div>

        <div className="mb-8 flex flex-col md:flex-row items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex-1 w-full flex flex-col">
            <label className="mb-1 text-xs font-bold uppercase tracking-wider text-slate-500">Fiscal Period</label>
            <select
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-accent-blue"
              value={selectedPeriod}
              onChange={(e) => setSelectedPeriod(e.target.value)}
            >
              <option value="">-- Select Period --</option>
              {periods.map(p => (
                <option key={p.id} value={p.id}>{p.periodName} ({p.startDate} to {p.endDate})</option>
              ))}
            </select>
          </div>
          
          <div className="flex-none w-full md:w-auto mt-4 md:mt-5">
            <button
              onClick={handleGenerate}
              disabled={loading || !selectedPeriod}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-accent-blue px-6 py-2 text-sm font-bold text-white shadow-md shadow-accent-blue/20 hover:bg-blue-700 transition-all disabled:opacity-50"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <Search size={18} />
              )}
              Generate
            </button>
          </div>
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-600">
            {error}
          </div>
        )}

        {data.length > 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <div className="border-b border-slate-200 bg-slate-50 px-6 py-4">
              <div className="grid grid-cols-12 gap-4">
                <div className="col-span-9 text-xs font-bold uppercase tracking-wider text-slate-500">Particulars</div>
                <div className="col-span-3 text-right text-xs font-bold uppercase tracking-wider text-slate-500">Amount</div>
              </div>
            </div>
            <div className="flex flex-col">
              {data.map((row, index) => {
                const indentClass = `pl-[${Math.min(row.levelNo * 24, 120)}px]`; // Indent based on level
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
        ) : (
          !loading && !error && (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 py-24 bg-white/50">
              <FileText size={48} className="mb-4 text-slate-200" strokeWidth={1} />
              <h3 className="text-lg font-bold text-slate-700">No Statement Generated</h3>
              <p className="mt-1 text-sm font-medium text-slate-500">Select a fiscal period and click Generate</p>
            </div>
          )
        )}
      </div>
    </div>
  );
}
