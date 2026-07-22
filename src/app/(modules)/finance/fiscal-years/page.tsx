"use client";

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { FiscalYearService, FiscalYearDTO } from '@/services/finance/fiscal-year.service';

export default function FiscalYearsPage() {
  const router = useRouter();
  const [years, setYears] = useState<FiscalYearDTO[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchYears = async () => {
    try {
      setLoading(true);
      const data = await FiscalYearService.getAll();
      setYears(data);
    } catch (error) {
      console.error("Failed to fetch fiscal years", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchYears();
  }, []);

  const handleDelete = async (id: number) => {
    if (confirm("Are you sure you want to delete this fiscal year and all its periods?")) {
      try {
        await FiscalYearService.delete(id);
        fetchYears();
      } catch (error) {
        console.error("Failed to delete", error);
      }
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Fiscal Years</h1>
        <button 
          onClick={() => router.push('/finance/fiscal-years/manage')}
          className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 shadow-sm font-medium"
        >
          <span>+ New Fiscal Year</span>
        </button>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Year Code</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Dates</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Periods</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {loading ? (
              <tr><td colSpan={5} className="px-6 py-4 text-center">Loading...</td></tr>
            ) : years.length === 0 ? (
              <tr><td colSpan={5} className="px-6 py-4 text-center text-gray-500">No fiscal years found.</td></tr>
            ) : (
              years.map((year) => (
                <tr key={year.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{year.yearCode}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {year.startDate} to {year.endDate}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {year.lines?.length || 0} Periods
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${year.closed ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'}`}>
                      {year.closed ? 'Closed' : 'Open'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <button 
                      onClick={() => router.push(`/finance/fiscal-years/manage?id=${year.id}`)} 
                      className="text-blue-600 hover:text-blue-900 mr-4 font-medium"
                    >
                      Edit
                    </button>
                    <button 
                      onClick={() => year.id && handleDelete(year.id)} 
                      className="text-red-600 hover:text-red-900 font-medium"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
