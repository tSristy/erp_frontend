"use client";

import React, { useState, useEffect } from 'react';
import { ReportService, TrialBalanceRowDto } from '@/services/finance/report-service';
import { FiscalYearService, FiscalYearDTO } from '@/services/finance/fiscal-year.service';
import { formatCurrency } from '@/utils/formatters';

export default function TrialBalancePage() {
  const [data, setData] = useState<TrialBalanceRowDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [periodId, setPeriodId] = useState<number | ''>(''); 
  const [fiscalYears, setFiscalYears] = useState<FiscalYearDTO[]>([]);

  useEffect(() => {
    const fetchYears = async () => {
      try {
        const years = await FiscalYearService.getAll();
        setFiscalYears(years);
        if (years.length > 0 && years[0].lines && years[0].lines.length > 0 && years[0].lines[0].id) {
          setPeriodId(years[0].lines[0].id);
        }
      } catch (e) {
        console.error(e);
      }
    };
    fetchYears();
  }, []);

  const loadReport = async () => {
    if (!periodId) return;
    try {
      setLoading(true);
      const result = await ReportService.getTrialBalance(Number(periodId));
      setData(result);
    } catch (error) {
      console.error("Failed to load trial balance", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (periodId) loadReport();
  }, [periodId]);

  const totalDebit = data.reduce((sum, row) => sum + row.closingDebit, 0);
  const totalCredit = data.reduce((sum, row) => sum + row.closingCredit, 0);

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Trial Balance</h1>
        <div className="flex items-center space-x-2">
          <label className="text-sm font-medium">Fiscal Period:</label>
          <select 
            value={periodId} 
            onChange={(e) => setPeriodId(e.target.value === '' ? '' : Number(e.target.value))}
            className="w-48 px-3 py-2 border rounded-md focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="">Select a period...</option>
            {fiscalYears.map(year => (
              <optgroup key={year.id} label={year.yearCode}>
                {year.lines?.map(period => (
                  <option key={period.id} value={period.id}>
                    {period.periodName} ({period.startDate} to {period.endDate})
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          <button 
            onClick={loadReport}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
            disabled={!periodId || loading}
          >
            Refresh
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
              <tr>
                <th className="px-4 py-3">Account Code</th>
                <th className="px-4 py-3">Account Name</th>
                <th className="px-4 py-3 text-right text-slate-500">Opening (Dr)</th>
                <th className="px-4 py-3 text-right text-slate-500">Opening (Cr)</th>
                <th className="px-4 py-3 text-right text-blue-500">Period (Dr)</th>
                <th className="px-4 py-3 text-right text-blue-500">Period (Cr)</th>
                <th className="px-4 py-3 text-right font-bold text-slate-700">Closing (Dr)</th>
                <th className="px-4 py-3 text-right font-bold text-slate-700">Closing (Cr)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={8} className="text-center py-8 text-slate-500">Loading...</td></tr>
              ) : data.length === 0 ? (
                <tr><td colSpan={8} className="text-center py-8 text-slate-500">No data found for this period</td></tr>
              ) : (
                <>
                  {data.map((row) => (
                    <tr key={row.accountId} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-4 py-3 font-medium text-slate-900">{row.accountCode}</td>
                      <td className="px-4 py-3">{row.accountName}</td>
                      <td className="px-4 py-3 text-right text-slate-500">{formatCurrency(row.openingDebit)}</td>
                      <td className="px-4 py-3 text-right text-slate-500">{formatCurrency(row.openingCredit)}</td>
                      <td className="px-4 py-3 text-right text-blue-600/70">{formatCurrency(row.periodDebit)}</td>
                      <td className="px-4 py-3 text-right text-blue-600/70">{formatCurrency(row.periodCredit)}</td>
                      <td className="px-4 py-3 text-right font-semibold text-slate-900">{formatCurrency(row.closingDebit)}</td>
                      <td className="px-4 py-3 text-right font-semibold text-slate-900">{formatCurrency(row.closingCredit)}</td>
                    </tr>
                  ))}
                  <tr className="bg-slate-50 font-bold border-t-2 border-slate-200">
                    <td colSpan={6} className="px-4 py-4 text-right text-slate-700 uppercase tracking-wider text-xs">Total Closing Balance</td>
                    <td className="px-4 py-4 text-right text-lg text-emerald-600">{formatCurrency(totalDebit)}</td>
                    <td className="px-4 py-4 text-right text-lg text-rose-600">{formatCurrency(totalCredit)}</td>
                  </tr>
                </>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
