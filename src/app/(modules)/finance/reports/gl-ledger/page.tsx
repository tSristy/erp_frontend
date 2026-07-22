"use client";

import React, { useState, useEffect } from 'react';
import { ReportService, LedgerRowDto } from '@/services/finance/report-service';
import { LedgerTable } from '@/components/forms/finance/LedgerTable';

export default function GlLedgerPage() {
  const [data, setData] = useState<LedgerRowDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [startDate, setStartDate] = useState('2026-01-01');
  const [endDate, setEndDate] = useState('2026-12-31');
  const [glCode, setGlCode] = useState('');

  const loadReport = async () => {
    if (!glCode || !startDate || !endDate) return;
    try {
      setLoading(true);
      const result = await ReportService.getGlLedger(glCode, startDate, endDate);
      setData(result);
    } catch (error) {
      console.error("Failed to load GL ledger", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (glCode) loadReport();
  }, [startDate, endDate, glCode]);

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-900 tracking-tight">General Ledger</h1>
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium">GL Code:</label>
            <input 
              type="text" 
              value={glCode} 
              onChange={(e) => setGlCode(e.target.value)}
              className="w-32 px-2 py-1 border rounded"
              placeholder="e.g. 1010"
            />
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium">Start Date:</label>
            <input 
              type="date" 
              value={startDate} 
              onChange={(e) => setStartDate(e.target.value)}
              className="w-40 px-2 py-1 border rounded"
            />
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium">End Date:</label>
            <input 
              type="date" 
              value={endDate} 
              onChange={(e) => setEndDate(e.target.value)}
              className="w-40 px-2 py-1 border rounded"
            />
          </div>
          <button 
            onClick={loadReport}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Refresh
          </button>
        </div>
      </div>

      <div className="mt-6">
        <LedgerTable 
          data={data} 
          loading={loading} 
          title={`Ledger Details (Account: ${glCode || 'None'}, Date: ${startDate} to ${endDate})`} 
        />
      </div>
    </div>
  );
}
