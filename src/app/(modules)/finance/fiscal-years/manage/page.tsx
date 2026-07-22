"use client";

import React, { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { FiscalYearService, FiscalYearDTO, FiscalPeriodDTO } from '@/services/finance/fiscal-year.service';

function ManageFiscalYearContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const idParam = searchParams.get('id');
  const id = idParam ? parseInt(idParam, 10) : null;

  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<FiscalYearDTO>({
    yearCode: '',
    startDate: '',
    endDate: '',
    active: true,
    closed: false,
    lines: []
  });

  useEffect(() => {
    if (id) {
      const fetchYear = async () => {
        try {
          setLoading(true);
          const data = await FiscalYearService.getById(id);
          setFormData({ ...data, lines: data.lines || [] });
        } catch (error) {
          console.error("Failed to fetch fiscal year", error);
        } finally {
          setLoading(false);
        }
      };
      fetchYear();
    }
  }, [id]);

  const handleSave = async () => {
    try {
      if (id) {
        await FiscalYearService.update(id, formData);
      } else {
        await FiscalYearService.create(formData);
      }
      router.push('/finance/fiscal-years');
    } catch (error) {
      console.error("Failed to save fiscal year", error);
      alert("Failed to save. Check console for details.");
    }
  };

  const addPeriodLine = () => {
    setFormData(prev => ({
      ...prev,
      lines: [...prev.lines, { periodName: '', startDate: '', endDate: '', periodStatus: 'OPEN' }]
    }));
  };

  const removePeriodLine = (index: number) => {
    setFormData(prev => ({
      ...prev,
      lines: prev.lines.filter((_, i) => i !== index)
    }));
  };

  const updatePeriodLine = (index: number, field: keyof FiscalPeriodDTO, value: any) => {
    setFormData(prev => {
      const newLines = [...prev.lines];
      newLines[index] = { ...newLines[index], [field]: value };
      return { ...prev, lines: newLines };
    });
  };

  if (loading) {
    return <div className="p-6 text-center text-gray-500">Loading...</div>;
  }

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between border-b pb-4">
        <div className="flex items-center space-x-4">
          <button 
            onClick={() => router.push('/finance/fiscal-years')}
            className="p-2 text-gray-500 hover:text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-full transition-colors font-bold"
          >
            &larr; Back
          </button>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
            {id ? 'Edit Fiscal Year' : 'New Fiscal Year'}
          </h1>
        </div>
        <div className="flex space-x-3">
          <button 
            onClick={() => router.push('/finance/fiscal-years')}
            className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 bg-white shadow-sm font-medium"
          >
            Cancel
          </button>
          <button 
            onClick={handleSave}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 shadow-sm font-medium"
          >
            Save Fiscal Year
          </button>
        </div>
      </div>
      
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 space-y-8">
        <div>
          <h3 className="text-lg font-semibold text-gray-900 border-b pb-2 mb-4">General Information</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Year Code</label>
              <input 
                type="text" 
                value={formData.yearCode} 
                onChange={e => setFormData({...formData, yearCode: e.target.value})}
                className="w-full border border-gray-300 rounded-md shadow-sm px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                placeholder="e.g. FY-2026"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
              <input 
                type="date" 
                value={formData.startDate} 
                onChange={e => setFormData({...formData, startDate: e.target.value})}
                className="w-full border border-gray-300 rounded-md shadow-sm px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">End Date</label>
              <input 
                type="date" 
                value={formData.endDate} 
                onChange={e => setFormData({...formData, endDate: e.target.value})}
                className="w-full border border-gray-300 rounded-md shadow-sm px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>
          
          <div className="mt-4 flex items-center space-x-6">
            <label className="flex items-center space-x-2 cursor-pointer">
              <input 
                type="checkbox" 
                checked={formData.closed} 
                onChange={e => setFormData({...formData, closed: e.target.checked})}
                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 w-4 h-4"
              />
              <span className="text-sm font-medium text-gray-700">Closed Year</span>
            </label>
          </div>
        </div>

        <div>
          <div className="flex justify-between items-center border-b pb-2 mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Fiscal Periods</h3>
            <button 
              onClick={addPeriodLine}
              className="text-sm px-3 py-1.5 bg-green-50 text-green-700 border border-green-200 rounded hover:bg-green-100 flex items-center space-x-1 font-medium transition-colors"
            >
              <span>+ Add Period</span>
            </button>
          </div>
          
          <div className="border border-gray-200 rounded-lg overflow-hidden">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Name</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Start Date</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">End Date</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Status</th>
                  <th className="px-4 py-3 w-10"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 bg-white">
                {formData.lines.map((line, index) => (
                  <tr key={index} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-2">
                      <input 
                        type="text" 
                        value={line.periodName}
                        onChange={e => updatePeriodLine(index, 'periodName', e.target.value)}
                        className="w-full border-gray-300 rounded shadow-sm text-sm px-3 py-1.5 focus:ring-blue-500 focus:border-blue-500"
                        placeholder="e.g. Jan 26"
                      />
                    </td>
                    <td className="px-4 py-2">
                      <input 
                        type="date" 
                        value={line.startDate}
                        onChange={e => updatePeriodLine(index, 'startDate', e.target.value)}
                        className="w-full border-gray-300 rounded shadow-sm text-sm px-3 py-1.5 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </td>
                    <td className="px-4 py-2">
                      <input 
                        type="date" 
                        value={line.endDate}
                        onChange={e => updatePeriodLine(index, 'endDate', e.target.value)}
                        className="w-full border-gray-300 rounded shadow-sm text-sm px-3 py-1.5 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </td>
                    <td className="px-4 py-2">
                      <select
                        value={line.periodStatus}
                        onChange={e => updatePeriodLine(index, 'periodStatus', e.target.value)}
                        className="w-full border-gray-300 rounded shadow-sm text-sm px-3 py-1.5 focus:ring-blue-500 focus:border-blue-500 bg-white"
                      >
                        <option value="OPEN">OPEN</option>
                        <option value="CLOSED">CLOSED</option>
                      </select>
                    </td>
                    <td className="px-4 py-2 text-right">
                      <button onClick={() => removePeriodLine(index)} className="p-1.5 text-sm font-medium text-red-500 hover:text-red-700 hover:bg-red-50 rounded transition-colors">
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
                {formData.lines.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-12 text-center">
                      <p className="text-sm text-gray-500 mb-2">No periods added yet.</p>
                      <button 
                        onClick={addPeriodLine}
                        className="text-sm text-blue-600 hover:text-blue-800 font-medium"
                      >
                        + Add your first period
                      </button>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ManageFiscalYearPage() {
  return (
    <Suspense fallback={<div className="p-6 text-center text-gray-500">Loading form...</div>}>
      <ManageFiscalYearContent />
    </Suspense>
  );
}
