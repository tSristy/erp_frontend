"use client";

import React, { useState, useEffect, useRef } from "react";
import { 
  FileText, 
  Search, 
  ChevronDown, 
  BookOpen, 
  PieChart, 
  TrendingUp, 
  Users, 
  Building2, 
  Layers, 
  ClipboardList
} from "lucide-react";
import { ReportService, LedgerRowDto, TrialBalanceRowDto } from '@/services/finance/report-service';
import { generateFinancialStatement, FinancialStatementRowDto } from '@/services/finance/financial-statement-service';
import { FiscalYearService, FiscalYearDTO } from '@/services/finance/fiscal-year.service';
import { LedgerTable } from '@/components/forms/finance/LedgerTable';
import { api } from '@/utils/api.service';
import FinancialStatementViewer from './FinancialStatementViewer';
import { formatCurrency } from '@/utils/formatters';
import { useRouter } from 'next/navigation';

const REPORT_TABS = [
  { id: "balance-sheet", name: "Balance Sheet", icon: Building2, type: "statement", apiType: "BALANCE_SHEET" },
  { id: "income-statement", name: "Income Statement", icon: TrendingUp, type: "statement", apiType: "INCOME_STATEMENT" },
  { id: "cash-flow", name: "Cash Flow", icon: PieChart, type: "statement", apiType: "CASH_FLOW" },
  { id: "trial-balance", name: "Trial Balance", icon: ClipboardList, type: "trial-balance" },
  { id: "gl-ledger", name: "GL Ledger", icon: BookOpen, type: "ledger" },
  { id: "customer-ledger", name: "Customer Ledger", icon: Users, type: "ledger" },
  { id: "vendor-ledger", name: "Vendor Ledger", icon: Building2, type: "ledger" },
  { id: "subledger", name: "Universal Subledger", icon: Layers, type: "subledger" },
  { id: "customer-aging", name: "Customer Aging", icon: Users, type: "link", path: "/finance/aging/customer" },
  { id: "vendor-aging", name: "Vendor Aging", icon: Building2, type: "link", path: "/finance/aging/vendor" },
];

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

export default function FinanceReportsPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState(REPORT_TABS[0].id);
  
  // Data states
  const [statementData, setStatementData] = useState<FinancialStatementRowDto[]>([]);
  const [ledgerData, setLedgerData] = useState<LedgerRowDto[]>([]);
  const [trialBalanceData, setTrialBalanceData] = useState<TrialBalanceRowDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Filters state
  const [fiscalYears, setFiscalYears] = useState<FiscalYearDTO[]>([]);
  const [periodId, setPeriodId] = useState<number | ''>('');
  const [startDate, setStartDate] = useState('2026-01-01');
  const [endDate, setEndDate] = useState('2026-12-31');
  const [glCode, setGlCode] = useState('');
  const [customerCode, setCustomerCode] = useState('');
  const [vendorCode, setVendorCode] = useState('');
  
  // Subledger states
  const [dimensionType, setDimensionType] = useState('PROJECT');
  const [dimensionCode, setDimensionCode] = useState('');
  const [dimensionEntities, setDimensionEntities] = useState<any[]>([]);
  const [loadingEntities, setLoadingEntities] = useState(false);

  // Dropdown UI state
  const [isReportDropdownOpen, setIsReportDropdownOpen] = useState(false);
  const [reportSearchQuery, setReportSearchQuery] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsReportDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Fetch Fiscal Years (used by statements and trial balance)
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

  // Fetch Subledger Entities
  useEffect(() => {
    const fetchEntities = async () => {
      const selectedDim = DIMENSION_OPTIONS.find(d => d.value === dimensionType);
      if (!selectedDim) return;
      
      setLoadingEntities(true);
      try {
        const res = await api.get(selectedDim.api);
        if (res.success) {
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
    
    if (activeTab === 'subledger') {
      fetchEntities();
    }
  }, [dimensionType, activeTab]);

  // Clear data when switching tabs
  useEffect(() => {
    setStatementData([]);
    setLedgerData([]);
    setTrialBalanceData([]);
    setError(null);
  }, [activeTab]);

  const activeReportObj = REPORT_TABS.find(t => t.id === activeTab) || REPORT_TABS[0];
  const ActiveIcon = activeReportObj.icon;

  const fetchReportData = async () => {
    setLoading(true);
    setError(null);
    try {
      if (activeReportObj.type === "statement") {
        if (!periodId) throw new Error("Please select a fiscal period");
        const result = await generateFinancialStatement(activeReportObj.apiType as any, periodId);
        setStatementData(result.filter(r => r.visible !== false));
      } 
      else if (activeReportObj.type === "trial-balance") {
        if (!periodId) throw new Error("Please select a fiscal period");
        const result = await ReportService.getTrialBalance(Number(periodId));
        setTrialBalanceData(result);
      }
      else if (activeTab === "gl-ledger") {
        if (!glCode) throw new Error("Please enter a GL Code");
        const result = await ReportService.getGlLedger(glCode, startDate, endDate);
        setLedgerData(result);
      }
      else if (activeTab === "customer-ledger") {
        if (!customerCode) throw new Error("Please enter a Customer Code");
        const result = await ReportService.getCustomerLedger(customerCode, startDate, endDate);
        setLedgerData(result);
      }
      else if (activeTab === "vendor-ledger") {
        if (!vendorCode) throw new Error("Please enter a Vendor Code");
        const result = await ReportService.getVendorLedger(vendorCode, startDate, endDate);
        setLedgerData(result);
      }
      else if (activeTab === "subledger") {
        if (!dimensionCode) throw new Error("Please select an entity");
        const result = await ReportService.getSubledger(dimensionType, dimensionCode, startDate, endDate);
        setLedgerData(result);
      }
    } catch (err: any) {
      console.error("Failed to fetch report", err);
      setError(err.message || "Failed to load report");
    } finally {
      setLoading(false);
    }
  };

  const filteredReportTabs = REPORT_TABS.filter(tab =>
    tab.name.toLowerCase().includes(reportSearchQuery.toLowerCase())
  );

  const selectedDimLabel = DIMENSION_OPTIONS.find(d => d.value === dimensionType)?.label || '';
  const totalDebit = trialBalanceData.reduce((sum, row) => sum + row.closingDebit, 0);
  const totalCredit = trialBalanceData.reduce((sum, row) => sum + row.closingCredit, 0);

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mx-auto max-w-7xl">

        {/* Header with Searchable Report Selector Parallel to Title  */}
        <div className="mb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">Finance Reports</h1>
            <p className="text-xs font-medium text-slate-500">Comprehensive financial statements, ledgers, and operational analytics.</p>
          </div>

          {/* Searchable Report Selector Dropdown */}
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setIsReportDropdownOpen(!isReportDropdownOpen)}
              className="flex items-center justify-between gap-3 bg-slate-900 hover:bg-slate-800 border border-slate-200 px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-50 transition-all min-w-[240px]"
            >
              <div className="flex items-center gap-2">
                <ActiveIcon size={18} className="text-slate-200" />
                <span>{activeReportObj.name}</span>
              </div>
              <ChevronDown size={16} className={`text-slate-200 transition-transform ${isReportDropdownOpen ? "rotate-180" : ""}`} />
            </button>

            {isReportDropdownOpen && (
              <div className="absolute right-0 mt-2 w-72 bg-white rounded-2xl shadow-xl border border-slate-100 p-2 z-50">
                <div className="relative mb-2 px-2 pt-2">
                  <Search size={14} className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search reports..."
                    value={reportSearchQuery}
                    onChange={(e) => setReportSearchQuery(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs outline-none focus:border-slate-400 text-slate-800"
                    autoFocus
                  />
                </div>
                <div className="max-h-64 overflow-y-auto flex flex-col gap-1">
                  {filteredReportTabs.length === 0 ? (
                    <div className="py-4 text-center text-xs text-slate-400">No reports found</div>
                  ) : (
                    filteredReportTabs.map(tab => {
                      const Icon = tab.icon;
                      const isSelected = activeTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          onClick={() => {
                            if (tab.type === "link" && 'path' in tab && tab.path) {
                              router.push(tab.path);
                              return;
                            }
                            setActiveTab(tab.id);
                            setIsReportDropdownOpen(false);
                            setReportSearchQuery("");
                          }}
                          className={`flex items-center gap-2.5 w-full text-left px-3 py-2 rounded-xl text-xs font-semibold transition-all
                    ${isSelected ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}
                  `}
                        >
                          <Icon size={14} className={isSelected ? "text-white" : "text-slate-400"} />
                          {tab.name}
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Dynamic Filters Area */}
        <div className="bg-white p-5 rounded-2xl shadow-sm mb-6 flex flex-wrap items-end gap-4 border border-slate-100">
          
          {/* Period Filter (Statements & Trial Balance) */}
          {(activeReportObj.type === "statement" || activeReportObj.type === "trial-balance") && (
            <div className="flex-1 min-w-[200px]">
              <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500">Fiscal Period</label>
              <select 
                value={periodId} 
                onChange={(e) => setPeriodId(e.target.value === '' ? '' : Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-slate-400 bg-slate-50/50"
              >
                <option value="">-- Select Period --</option>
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
            </div>
          )}

          {/* GL Code (GL Ledger) */}
          {activeTab === "gl-ledger" && (
            <div className="flex-1 min-w-[150px]">
              <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500">GL Code</label>
              <input 
                type="text" 
                value={glCode} 
                onChange={(e) => setGlCode(e.target.value)}
                placeholder="e.g. 1010"
                className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-slate-400 bg-slate-50/50"
              />
            </div>
          )}

          {/* Customer Code (Customer Ledger) */}
          {activeTab === "customer-ledger" && (
            <div className="flex-1 min-w-[150px]">
              <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500">Customer Code</label>
              <input 
                type="text" 
                value={customerCode} 
                onChange={(e) => setCustomerCode(e.target.value)}
                placeholder="e.g. CUST01"
                className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-slate-400 bg-slate-50/50"
              />
            </div>
          )}

          {/* Vendor Code (Vendor Ledger) */}
          {activeTab === "vendor-ledger" && (
            <div className="flex-1 min-w-[150px]">
              <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500">Vendor Code</label>
              <input 
                type="text" 
                value={vendorCode} 
                onChange={(e) => setVendorCode(e.target.value)}
                placeholder="e.g. VEND01"
                className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-slate-400 bg-slate-50/50"
              />
            </div>
          )}

          {/* Subledger Dimensions */}
          {activeTab === "subledger" && (
            <>
              <div className="flex-1 min-w-[150px]">
                <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500">Dimension</label>
                <select 
                  value={dimensionType} 
                  onChange={(e) => setDimensionType(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-slate-400 bg-slate-50/50"
                >
                  {DIMENSION_OPTIONS.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
              <div className="flex-1 min-w-[150px]">
                <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500">{selectedDimLabel} Entity</label>
                <select 
                  value={dimensionCode} 
                  onChange={(e) => setDimensionCode(e.target.value)}
                  disabled={loadingEntities || dimensionEntities.length === 0}
                  className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-slate-400 bg-slate-50/50 disabled:opacity-50"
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
            </>
          )}

          {/* Date Range (Ledgers & Subledger) */}
          {(activeReportObj.type === "ledger" || activeReportObj.type === "subledger") && (
            <>
              <div className="flex-1 min-w-[150px]">
                <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500">Start Date</label>
                <input 
                  type="date" 
                  value={startDate} 
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-slate-400 bg-slate-50/50"
                />
              </div>
              <div className="flex-1 min-w-[150px]">
                <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500">End Date</label>
                <input 
                  type="date" 
                  value={endDate} 
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-slate-400 bg-slate-50/50"
                />
              </div>
            </>
          )}

          <button
            onClick={fetchReportData}
            disabled={loading}
            className="rounded-lg bg-slate-900 px-5 py-2 mb-1 text-sm font-semibold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700 hover:cursor-pointer disabled:opacity-50"
          >
            Generate
          </button>
        </div>
        
        {/* Error State */}
        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-600">
            {error}
          </div>
        )}

        {/* Dynamic Content Area */}
        <div className="flex gap-6">
          <div className="flex-1 min-w-0">
            <div className="py-3 mb-5 border-b border-slate-100 bg-white flex justify-between items-center">
              <h2 className="text-lg font-semibold tracking-tight text-slate-900 gap-2 flex items-center">
                {activeReportObj.name}
              </h2>
            </div>

            {/* Financial Statements */}
            {activeReportObj.type === "statement" && (
              <FinancialStatementViewer data={statementData} loading={loading} />
            )}

            {/* Trial Balance */}
            {activeReportObj.type === "trial-balance" && (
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
                        <tr><td colSpan={8} className="text-center py-8 text-slate-500">
                           <div className="animate-pulse flex items-center justify-center gap-2">
                             <div className="w-4 h-4 border border-slate-200 rounded-2xl bg-white shadow-sm animate-spin"></div>
                             Generating...
                           </div>
                        </td></tr>
                      ) : trialBalanceData.length === 0 ? (
                        <tr><td colSpan={8} className="text-center py-8 text-slate-500">No data found for this period</td></tr>
                      ) : (
                        <>
                          {trialBalanceData.map((row) => (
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
            )}

            {/* Ledgers */}
            {(activeReportObj.type === "ledger" || activeReportObj.type === "subledger") && (
              <LedgerTable 
                data={ledgerData} 
                loading={loading} 
                title={`${activeReportObj.name} Details`} 
              />
            )}

          </div>
        </div>
      </div>
    </div>
  );
}
