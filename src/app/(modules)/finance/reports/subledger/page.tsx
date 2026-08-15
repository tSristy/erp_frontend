"use client";

import React, { useState, useEffect } from 'react';
import { ReportService, LedgerRowDto } from '@/services/finance/report-service';
import { LedgerTable } from '@/components/forms/finance/LedgerTable';
import { api } from '@/utils/api.service';

const DIMENSION_OPTIONS = [
  { label: 'Project', value: 'PROJECT', api: '/api/finance/projects' },
  { label: 'Loan', value: 'LOAN', api: '/api/finance/loans' },
  { label: 'Internal Order', value: 'INTERNAL_ORDER', api: '/api/finance/internal-orders' },
  { label: 'Letter of Credit', value: 'LETTER_OF_CREDIT', api: '/api/inventory/letters-of-credit' },
  { label: 'Employee', value: 'EMPLOYEE', api: '/api/business-partners?role=EMPLOYEE' },
  { label: 'Customer', value: 'CUSTOMER', api: '/api/business-partners?role=CUSTOMER' },
  { label: 'Vendor', value: 'VENDOR', api: '/api/business-partners?role=VENDOR' },
  { label: 'Cost Center', value: 'COST_CENTER', api: '/api/finance/cost-centers' },
  { label: 'Profit Center', value: 'PROFIT_CENTER', api: '/api/finance/profit-centers' },
];

export default function UniversalLedgerPage() {
  const [dimensionType, setDimensionType] = useState('PROJECT');
  const [dimensionCode, setDimensionCode] = useState('');
  const [dimensionEntities, setDimensionEntities] = useState<any[]>([]);

  const [data, setData] = useState<LedgerRowDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingEntities, setLoadingEntities] = useState(false);
  const [startDate, setStartDate] = useState('2026-01-01');
  const [endDate, setEndDate] = useState('2026-12-31');

  // Fetch entities when dimension type changes
  useEffect(() => {
    const fetchEntities = async () => {
      const selectedDim = DIMENSION_OPTIONS.find(d => d.value === dimensionType);
      if (!selectedDim) return;
      
      setLoadingEntities(true);
      try {
        const res = await api.get(selectedDim.api);
        if (res.success) {
          // APIs usually return a Page object { content: [...] } or just an array
          const items = res.data?.content || res.data || [];
          setDimensionEntities(items);
          if (items.length > 0) {
            const first = items[0];
            setDimensionCode(first.code || first.lcNumber || first.id?.toString());
          } else {
            setDimensionCode('');
          }
        }
      } catch (err) {
        console.error("Failed to load dimension entities", err);
      } finally {
        setLoadingEntities(false);
      }
    };
    
    fetchEntities();
  }, [dimensionType]);

  const loadReport = async () => {
    if (!dimensionType || !dimensionCode || !startDate || !endDate) return;
    try {
      setLoading(true);
      const result = await ReportService.getSubledger(dimensionType, dimensionCode, startDate, endDate);
      setData(result);
    } catch (error) {
      console.error("Failed to load subledger", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (dimensionCode) {
      loadReport();
    } else {
      setData([]);
    }
  }, [dimensionCode, startDate, endDate]);

  // Clear data immediately when dimension type changes to avoid stale data while fetching
  useEffect(() => {
    setData([]);
  }, [dimensionType]);

  const selectedDimLabel = DIMENSION_OPTIONS.find(d => d.value === dimensionType)?.label || '';

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Universal Subledger</h1>
      </div>
      
      <div className="bg-white p-4 rounded-lg border shadow-sm flex flex-wrap gap-4 items-end">
        <div className="flex flex-col space-y-1">
          <label className="text-sm font-medium">Dimension:</label>
          <select 
            value={dimensionType} 
            onChange={(e) => setDimensionType(e.target.value)}
            className="w-48 px-3 py-2 border rounded text-sm bg-white"
          >
            {DIMENSION_OPTIONS.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>

        <div className="flex flex-col space-y-1">
          <label className="text-sm font-medium">{selectedDimLabel} Entity:</label>
          <select 
            value={dimensionCode} 
            onChange={(e) => setDimensionCode(e.target.value)}
            className="w-48 px-3 py-2 border rounded text-sm bg-white"
            disabled={loadingEntities || dimensionEntities.length === 0}
          >
            {dimensionEntities.length === 0 && <option value="">No entities found</option>}
            {dimensionEntities.map(ent => {
              const code = ent.code || ent.lcNumber || ent.id?.toString();
              const name = ent.name || ent.description || code;
              return (
                <option key={code} value={code}>{name} ({code})</option>
              );
            })}
          </select>
        </div>

        <div className="flex flex-col space-y-1">
          <label className="text-sm font-medium">Start Date:</label>
          <input 
            type="date" 
            value={startDate} 
            onChange={(e) => setStartDate(e.target.value)}
            className="w-40 px-3 py-2 border rounded text-sm"
          />
        </div>
        
        <div className="flex flex-col space-y-1">
          <label className="text-sm font-medium">End Date:</label>
          <input 
            type="date" 
            value={endDate} 
            onChange={(e) => setEndDate(e.target.value)}
            className="w-40 px-3 py-2 border rounded text-sm"
          />
        </div>
        
        <button 
          onClick={loadReport}
          disabled={loading || !dimensionCode}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 h-[38px] mb-[1px]"
        >
          {loading ? 'Loading...' : 'Generate Ledger'}
        </button>
      </div>

      <div className="mt-6">
        <LedgerTable 
          data={data} 
          loading={loading} 
          title={`${selectedDimLabel} Ledger (${dimensionCode || 'None'}, Date: ${startDate} to ${endDate})`} 
        />
      </div>
    </div>
  );
}
