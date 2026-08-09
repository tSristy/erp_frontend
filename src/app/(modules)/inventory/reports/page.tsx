"use client";

import React, { useState, useEffect } from "react";
import { 
  getMovementRegister, 
  getInventoryStock, 
  getInventoryAging, 
  getInventoryValuation, 
  getCurrentStockSerialNo, 
  getPurchaseSummary, 
  ReportFilter 
} from "@/services/inventory/inventory-report-service";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { BarChart2, Package, Clock, DollarSign, Target, Receipt, Filter } from "lucide-react";
import { api } from "@/utils/api.service";

const REPORT_TABS = [
  { id: "stock", name: "Inventory Stock", icon: Package, fetcher: getInventoryStock },
  { id: "movement", name: "Movement Register", icon: BarChart2, fetcher: getMovementRegister },
  { id: "aging", name: "Inventory Aging", icon: Clock, fetcher: getInventoryAging },
  { id: "valuation", name: "Valuation", icon: DollarSign, fetcher: getInventoryValuation },
  { id: "serial", name: "Serial Numbers", icon: Target, fetcher: getCurrentStockSerialNo },
  { id: "purchase", name: "Purchase Summary", icon: Receipt, fetcher: getPurchaseSummary },
];

export default function InventoryReportsPage() {
  const [activeTab, setActiveTab] = useState(REPORT_TABS[0].id);
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [columns, setColumns] = useState<Column<any>[]>([]);
  
  // Filters state
  const [filters, setFilters] = useState<ReportFilter>({});
  const [companies, setCompanies] = useState<any[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 20;

  useEffect(() => {
    // Fetch filter lookups
    api.get("/api/organization/companies?size=100").then(res => {
      if (res.success) {
        // Handle paginated response structure from CompanyController
        setCompanies(res.data.content || res.data || []);
      }
    });
    api.get("/api/inventory/warehouses").then(res => {
      if (res.success) {
        setWarehouses(res.data || []);
      }
    });
  }, []);

  useEffect(() => {
    fetchReportData();
  }, [activeTab]);

  const fetchReportData = async () => {
    setLoading(true);
    setCurrentPage(1);
    try {
      const activeReport = REPORT_TABS.find(t => t.id === activeTab);
      if (activeReport) {
        const result = await activeReport.fetcher(filters);
        
        // Dynamically build columns based on the first row of data
        if (result && result.length > 0) {
          const firstRow = result[0];
          const dynamicColumns = Object.keys(firstRow).map(key => {
            return {
              header: key.replace(/([A-Z])/g, ' $1').trim(), // Convert camelCase to Title Case
              key: key,
              render: (row: any) => {
                const val = row[key];
                if (typeof val === 'number' && key.toLowerCase().includes('date') === false) {
                  return <span className="font-medium text-slate-800">{val.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}</span>;
                }
                if (key.toLowerCase().includes('date') && val) {
                   return <span className="text-slate-600">{new Date(val).toLocaleDateString()}</span>;
                }
                return <span className="text-slate-700">{val || '-'}</span>;
              }
            };
          });
          setColumns(dynamicColumns);
        } else {
          setColumns([]);
        }
        
        setData(result || []);
      }
    } catch (error) {
      console.error("Failed to fetch report", error);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (key: keyof ReportFilter, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined }));
  };

  // Client-side pagination
  const paginatedData = data.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
  const totalPages = Math.max(1, Math.ceil(data.length / itemsPerPage));

  return (
    <div className="min-h-screen bg-slate-50 p-8 font-sans">
      <div className="mx-auto max-w-7xl">
        
        <div className="mb-8">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Inventory Reports</h1>
          <p className="text-sm font-medium text-slate-500 mt-1">Real-time insights and analytics for your supply chain.</p>
        </div>

        {/* Filters */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 mb-6 flex flex-wrap items-end gap-4">
          <div className="flex-1 min-w-[200px]">
            <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5"><Filter size={12}/> Company</label>
            <select 
              className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-slate-400 bg-slate-50/50"
              onChange={(e) => handleFilterChange('companyId', e.target.value)}
              value={filters.companyId || ""}
            >
              <option value="">All Companies</option>
              {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          
          <div className="flex-1 min-w-[200px]">
            <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500">Warehouse</label>
            <select 
              className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-slate-400 bg-slate-50/50"
              onChange={(e) => handleFilterChange('warehouseId', e.target.value)}
              value={filters.warehouseId || ""}
            >
              <option value="">All Warehouses</option>
              {warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
          </div>
          
          <div className="flex-1 min-w-[150px]">
            <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500">Start Date / As Of</label>
            <input 
              type="date"
              className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-slate-400 bg-slate-50/50"
              onChange={(e) => {
                 handleFilterChange('startDate', e.target.value);
                 handleFilterChange('asOfDate', e.target.value);
              }}
              value={filters.startDate || filters.asOfDate || ""}
            />
          </div>
          
          <div className="flex-1 min-w-[150px]">
            <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500">End Date</label>
            <input 
              type="date"
              className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-slate-400 bg-slate-50/50"
              onChange={(e) => handleFilterChange('endDate', e.target.value)}
              value={filters.endDate || ""}
            />
          </div>

          <button 
            onClick={fetchReportData}
            className="px-6 py-2.5 bg-slate-900 text-white font-bold text-sm rounded-xl hover:bg-slate-800 transition-colors shadow-md shadow-slate-900/10"
          >
            Generate
          </button>
        </div>

        <div className="flex gap-6">
          {/* Sidebar Tabs */}
          <div className="w-64 shrink-0">
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-3 flex flex-col gap-1 sticky top-8">
              {REPORT_TABS.map(tab => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-3 w-full text-left px-4 py-3 rounded-xl transition-all duration-200 text-sm font-semibold
                      ${isActive 
                        ? 'bg-slate-900 text-white shadow-md shadow-slate-900/10 scale-[1.02]' 
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                      }`}
                  >
                    <Icon size={18} className={isActive ? "text-white" : "text-slate-400"} />
                    {tab.name}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Data Table Area */}
          <div className="flex-1 min-w-0">
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
              <div className="px-6 py-5 border-b border-slate-100 bg-white flex justify-between items-center">
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  {REPORT_TABS.find(t => t.id === activeTab)?.name}
                  <span className="text-xs font-bold bg-slate-100 text-slate-500 px-2 py-1 rounded-full">{data.length} records</span>
                </h2>
              </div>
              
              {loading ? (
                <div className="flex justify-center items-center h-64 text-slate-400 text-sm font-medium">
                  <div className="animate-pulse flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-slate-300 border-t-slate-800 rounded-full animate-spin"></div>
                    Generating report...
                  </div>
                </div>
              ) : data.length === 0 ? (
                <div className="flex flex-col justify-center items-center h-64 text-slate-400">
                  <BarChart2 size={48} className="mb-4 text-slate-200" strokeWidth={1} />
                  <p className="text-sm font-medium text-slate-500">No data found for the selected criteria.</p>
                </div>
              ) : (
                <DataTable
                  columns={columns}
                  data={paginatedData}
                  currentPage={currentPage}
                  totalPages={totalPages}
                  onPageChange={setCurrentPage}
                  totalItems={data.length}
                  itemsPerPage={itemsPerPage}
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
