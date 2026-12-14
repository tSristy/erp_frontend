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
  ClipboardList, Printer, Download
} from "lucide-react";
import { ReportService, LedgerRowDto, TrialBalanceRowDto } from '@/services/finance/report-service';
import { generateFinancialStatement, FinancialStatementRowDto } from '@/services/finance/financial-statement-service';
import { FiscalYearService, FiscalYearDTO } from '@/services/finance/fiscal-year.service';
import { LedgerTable } from '@/components/forms/finance/LedgerTable';
import { api } from '@/utils/api.service';
import FinancialStatementViewer from './FinancialStatementViewer';
import { formatReportMoney } from '@/utils/finance/report-money';
import { openFinancePrintPreview, FinancePrintable } from '@/utils/finance/print-finance-report';
import { getReportEntityOptions } from '@/services/finance/report-entity-options';
import ReportSearchSelect, { ReportOption } from '@/components/forms/finance/ReportSearchSelect';
import { getCompanyById } from '@/services/organizations/company-service';
import { getCurrentCompanyId } from '@/utils/company-context';
import { useRouter } from 'next/navigation';
import { fetchMenusAction } from '@/app/actions';
import { getCustomerAging, getVendorAging } from "@/services/finance/aging-service";
import * as Icons from "lucide-react";

const REPORT_CONFIGS: Record<string, any> = {
  "balance-sheet": { type: "statement", apiType: "BALANCE_SHEET" },
  "income-statement": { type: "statement", apiType: "INCOME_STATEMENT" },
  "cash-flow": { type: "statement", apiType: "CASH_FLOW" },
  "trial-balance": { type: "trial-balance" },
  "gl-ledger": { type: "ledger" },
  "customer-ledger": { type: "ledger" },
  "vendor-ledger": { type: "ledger" },
  "subledger": { type: "subledger" },
  "customer-aging": { type: "aging", apiType: "CUSTOMER" },
  "vendor-aging": { type: "aging", apiType: "VENDOR" },
  "customer": { type: "aging", apiType: "CUSTOMER" },
  "vendor": { type: "aging", apiType: "VENDOR" },
};

const DIMENSION_OPTIONS = [
  { label: 'Project', value: 'PROJECT', api: '/api/v1/finance/projects' },
  { label: 'Loan', value: 'LOAN', api: '/api/v1/finance/loans' },
  { label: 'Internal Order', value: 'INTERNAL_ORDER', api: '/api/v1/finance/internal-orders' },
  { label: 'Letter of Credit', value: 'LETTER_OF_CREDIT', api: '/api/v1/inventory/letters-of-credit' },
  { label: 'Employee', value: 'EMPLOYEE', api: '/api/v1/hr/employees' },
  { label: 'Customer', value: 'CUSTOMER', api: '/api/v1/inventory/business-partners?role=CUSTOMER' },
  { label: 'Vendor', value: 'VENDOR', api: '/api/v1/inventory/business-partners?role=VENDOR' },
  { label: 'Cost Center', value: 'COST_CENTER', api: '/api/v1/finance/cost-centers' },
  { label: 'Profit Center', value: 'PROFIT_CENTER', api: '/api/v1/finance/profit-centers' },
];

export default function FinanceReportsPage() {
  const router = useRouter();
  const [reportTabs, setReportTabs] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState("");
  const [agingData, setAgingData] = useState<any[]>([]);
  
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
  const [entityError, setEntityError] = useState('');
  const [ledgerOptions, setLedgerOptions] = useState<ReportOption[]>([]);
  const [loadingLedgerOptions, setLoadingLedgerOptions] = useState(false);
  const [ledgerOptionsError, setLedgerOptionsError] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [companyCode, setCompanyCode] = useState('');
  const [currencyCode, setCurrencyCode] = useState('');
  const [companyError, setCompanyError] = useState('');
  const [generated, setGenerated] = useState(false);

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

  useEffect(() => {
    fetchMenusAction('finance').then(menus => {
      const reportMenus = menus.filter((m: any) => m.isReportMenu);
      const tabs = reportMenus.map((m: any) => {
        const id = m.path.split('/').pop() || '';
        const config = REPORT_CONFIGS[id] || {};
        const Icon = (Icons as any)[m.icon] || Icons.FileText;
        return { id, name: m.name, icon: Icon, path: m.path, ...config };
      });
      setReportTabs(tabs);
      if (tabs.length > 0 && !activeTab) {
        setActiveTab(tabs[0].id);
      }
    });
  }, []);

  // Currency must come from the selected company master; never infer USD/BDT.
  useEffect(() => {
    let cancelled = false;
    const companyId = getCurrentCompanyId();
    if (!companyId) { setCompanyError('Current company is not selected; amounts will be shown without a currency prefix.'); return; }
    getCompanyById(companyId).then(company => {
      if (cancelled) return;
      setCompanyName(company.name || '');
      setCompanyCode(company.code || '');
      setCurrencyCode(company.currencyCode || '');
      setCompanyError(company.currencyCode ? '' : 'Company master has no currency configured.');
    }).catch(err => {
      if (cancelled) return;
      setCompanyError(`Company currency could not be loaded: ${err?.message || 'API error'}`);
      setCurrencyCode('');
    });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    const type = activeTab === 'gl-ledger' ? 'GL' : activeTab === 'customer-ledger' ? 'CUSTOMER' : activeTab === 'vendor-ledger' ? 'VENDOR' : '';
    if (!type) return;
    let cancelled = false;
    setLedgerOptions([]); setLedgerOptionsError(''); setLoadingLedgerOptions(true);
    getReportEntityOptions(type).then(options => { if (!cancelled) setLedgerOptions(options); }).catch(err => {
      if (!cancelled) setLedgerOptionsError(err?.message || `Failed to load ${type} options`);
    }).finally(() => { if (!cancelled) setLoadingLedgerOptions(false); });
    return () => { cancelled = true; };
  }, [activeTab]);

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

  // Dimension options are always loaded from their actual master APIs.
  useEffect(() => {
    if (activeTab !== 'subledger') return;
    let cancelled = false;
    setDimensionCode(''); setDimensionEntities([]); setEntityError(''); setLoadingEntities(true);
    getReportEntityOptions(dimensionType).then(items => {
      if (!cancelled) setDimensionEntities(items);
    }).catch(err => {
      if (!cancelled) setEntityError(err?.message || 'Failed to load dimension entities');
    }).finally(() => { if (!cancelled) setLoadingEntities(false); });
    return () => { cancelled = true; };
  }, [dimensionType, activeTab]);

  // Clear data when switching tabs
  useEffect(() => {
    setStatementData([]);
    setLedgerData([]);
    setTrialBalanceData([]);
    setAgingData([]);
    setError(null);
    setGenerated(false);
  }, [activeTab]);

  const activeReportObj = reportTabs.find(t => t.id === activeTab) || reportTabs[0];
  const ActiveIcon = activeReportObj?.icon || Icons.FileText;
  if (!activeReportObj) return <div className="p-10">Loading reports...</div>;

  const fetchReportData = async () => {
    setLoading(true);
    setError(null);
    setGenerated(false);
    try {
      if ((activeReportObj.type === 'ledger' || activeReportObj.type === 'subledger') && startDate > endDate) {
        setError('Start Date cannot be after End Date'); return;
      }
      if (activeReportObj.type === "statement") {
        if (!periodId) { setError("Please select a fiscal period"); setLoading(false); return; }
        const result = await generateFinancialStatement(activeReportObj.apiType as any, periodId);
        setStatementData(result.filter(r => r.visible !== false));
      } 
      else if (activeReportObj.type === "trial-balance") {
        if (!periodId) { setError("Please select a fiscal period"); setLoading(false); return; }
        const result = await ReportService.getTrialBalance(Number(periodId));
        setTrialBalanceData(result);
      }
      else if (activeTab === "gl-ledger") {
        if (!glCode) { setError("Please enter a GL Code"); setLoading(false); return; }
        const result = await ReportService.getGlLedger(glCode, startDate, endDate);
        setLedgerData(result);
      }
      else if (activeTab === "customer-ledger") {
        if (!customerCode) { setError("Please enter a Customer Code"); setLoading(false); return; }
        const result = await ReportService.getCustomerLedger(customerCode, startDate, endDate);
        setLedgerData(result);
      }
      else if (activeTab === "vendor-ledger") {
        if (!vendorCode) { setError("Please enter a Vendor Code"); setLoading(false); return; }
        const result = await ReportService.getVendorLedger(vendorCode, startDate, endDate);
        setLedgerData(result);
      }
      else if (activeReportObj.type === "aging") {
        const result = activeReportObj.apiType === "CUSTOMER" 
            ? await getCustomerAging()
            : await getVendorAging();
        setAgingData(result);
      }
      else if (activeTab === "subledger") {
        if (!dimensionCode) { setError("Please select an entity"); setLoading(false); return; }
        const result = await ReportService.getSubledger(dimensionType, dimensionCode, startDate, endDate);
        setLedgerData(result);
      }
      setGenerated(true);
    } catch (err: any) {
      console.error("Failed to fetch report", err);
      setError(err.message || "Failed to load report");
    } finally {
      setLoading(false);
    }
  };

  const selectedDimLabel = DIMENSION_OPTIONS.find(d => d.value === dimensionType)?.label || '';
  const totalDebit = trialBalanceData.reduce((sum, row) => sum + row.closingDebit, 0);
  const totalCredit = trialBalanceData.reduce((sum, row) => sum + row.closingCredit, 0);

  const buildPrintReport = (): FinancePrintable => {
    const report: FinancePrintable = {
      title: activeReportObj.name,
      company: companyName || 'Company name unavailable',
      companyCode,
      currencyCode,
      period: activeReportObj.type === 'statement' || activeReportObj.type === 'trial-balance'
        ? fiscalYears.flatMap(year => year.lines || []).find(period => period.id === Number(periodId))?.periodName || String(periodId)
        : activeReportObj.type === 'aging' ? 'Current aging balances (API snapshot)' : `${startDate} to ${endDate}`,
      selection: activeTab === 'gl-ledger' ? ledgerOptions.find(item => item.value === glCode)?.label || glCode
        : activeTab === 'customer-ledger' ? ledgerOptions.find(item => item.value === customerCode)?.label || customerCode
        : activeTab === 'vendor-ledger' ? ledgerOptions.find(item => item.value === vendorCode)?.label || vendorCode
        : activeTab === 'subledger' ? `${selectedDimLabel}: ${dimensionEntities.find(item => item.value === dimensionCode)?.label || dimensionCode}` : '',
      headers: [], rows: [], numericColumns: [],
    };
    const m = (n: number | null | undefined) => formatReportMoney(n, currencyCode);
    if (activeReportObj.type === 'statement') {
      report.headers = ['Particulars', 'Amount']; report.numericColumns = [1];
      report.rows = statementData.map(row => [row.particulars, row.amount == null ? '' : m(row.amount)]);
    } else if (activeReportObj.type === 'trial-balance') {
      report.headers = ['Account Code', 'Account Name', 'Opening Dr', 'Opening Cr', 'Period Dr', 'Period Cr', 'Closing Dr', 'Closing Cr'];
      report.numericColumns = [2,3,4,5,6,7];
      report.rows = trialBalanceData.map(r => [r.accountCode,r.accountName,m(r.openingDebit),m(r.openingCredit),m(r.periodDebit),m(r.periodCredit),m(r.closingDebit),m(r.closingCredit)]);
      report.rows.push(['','TOTAL','','','','',m(totalDebit),m(totalCredit)]);
    } else if (activeReportObj.type === 'aging') {
      report.headers = [activeReportObj.apiType === 'CUSTOMER' ? 'Customer' : 'Vendor','Current','0-30 Days','31-60 Days','61-90 Days','Over 90 Days','Total Balance'];
      report.numericColumns = [1,2,3,4,5,6];
      report.rows = agingData.map(r => [r.partnerName,m(r.currentBalance),m(r.days30),m(r.days60),m(r.days90),m(r.daysOver90),m(r.totalBalance)]);
      report.rows.push(['TOTAL',...(['currentBalance','days30','days60','days90','daysOver90','totalBalance'] as const).map(key => m(agingData.reduce((sum,r) => sum + Number(r[key] || 0),0)))]);
    } else {
      report.headers = ['Date','Reference','Description','Debit','Credit','Balance']; report.numericColumns = [3,4,5];
      report.rows = ledgerData.map(r => [r.date,r.reference?.replace(/-null$/i, '') || '',r.description,m(r.debit),m(r.credit),m(r.balance)]);
    }
    return report;
  };

  const printReport = () => {
    if (!generated || loading) return;
    if (!openFinancePrintPreview(buildPrintReport())) {
      setError('Your browser blocked the print window. Allow pop-ups for this ERP and try again.');
    }
  };

  const filteredReportTabs = reportTabs.filter(tab =>
    tab.name.toLowerCase().includes(reportSearchQuery.toLowerCase())
  );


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
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Fiscal Period</label>
              <select 
                value={periodId} 
                onChange={(e) => { setPeriodId(e.target.value === '' ? '' : Number(e.target.value)); setGenerated(false); }}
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

          {activeTab === "gl-ledger" && <ReportSearchSelect label="GL Account" value={glCode} options={ledgerOptions} loading={loadingLedgerOptions} error={ledgerOptionsError} onChange={v => { setGlCode(v); setGenerated(false); }} placeholder="Search GL by code or name" />}
          {activeTab === "customer-ledger" && <ReportSearchSelect label="Customer" value={customerCode} options={ledgerOptions} loading={loadingLedgerOptions} error={ledgerOptionsError} onChange={v => { setCustomerCode(v); setGenerated(false); }} placeholder="Search customer by name or code" />}
          {activeTab === "vendor-ledger" && <ReportSearchSelect label="Vendor" value={vendorCode} options={ledgerOptions} loading={loadingLedgerOptions} error={ledgerOptionsError} onChange={v => { setVendorCode(v); setGenerated(false); }} placeholder="Search vendor by name or code" />}

          {/* Subledger Dimensions */}
          {activeTab === "subledger" && (
            <>
              <div className="flex-1 min-w-[170px]">
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Dimension</label>
                <select value={dimensionType} onChange={e => { setDimensionType(e.target.value); setGenerated(false); }} className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-slate-400 bg-slate-50/50">
                  {DIMENSION_OPTIONS.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
                </select>
              </div>
              <ReportSearchSelect label={`${selectedDimLabel} Entity`} value={dimensionCode} options={dimensionEntities} onChange={v => { setDimensionCode(v); setGenerated(false); }} loading={loadingEntities} error={entityError} disabled={loadingEntities} placeholder={`Search ${selectedDimLabel.toLowerCase()}...`} />
            </>
          )}

          {/* Date Range (Ledgers & Subledger) */}
          {(activeReportObj.type === "ledger" || activeReportObj.type === "subledger") && (
            <>
              <div className="flex-1 min-w-[150px]">
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Start Date</label>
                <input 
                  type="date" 
                  value={startDate} 
                  onChange={(e) => { setStartDate(e.target.value); setGenerated(false); }}
                  className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-slate-400 bg-slate-50/50"
                />
              </div>
              <div className="flex-1 min-w-[150px]">
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">End Date</label>
                <input 
                  type="date" 
                  value={endDate} 
                  onChange={(e) => { setEndDate(e.target.value); setGenerated(false); }}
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
        
        {companyError && <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-800" role="status">{companyError}</div>}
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
              <div className="flex items-center gap-2">
                <button type="button" onClick={printReport} disabled={!generated || loading} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40" title="Open professional A4 print preview"><Printer size={15} /> Print</button>
                <button type="button" onClick={printReport} disabled={!generated || loading} className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40" title="Choose Save as PDF in the browser print dialog"><Download size={15} /> Save PDF</button>
              </div>
            </div>

            {/* Financial Statements */}
            {activeReportObj.type === "statement" && (
              <FinancialStatementViewer data={statementData} loading={loading} currencyCode={currencyCode} />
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
                              <td className="px-4 py-3 text-right text-slate-500">{formatReportMoney(row.openingDebit, currencyCode)}</td>
                              <td className="px-4 py-3 text-right text-slate-500">{formatReportMoney(row.openingCredit, currencyCode)}</td>
                              <td className="px-4 py-3 text-right text-blue-600/70">{formatReportMoney(row.periodDebit, currencyCode)}</td>
                              <td className="px-4 py-3 text-right text-blue-600/70">{formatReportMoney(row.periodCredit, currencyCode)}</td>
                              <td className="px-4 py-3 text-right font-semibold text-slate-900">{formatReportMoney(row.closingDebit, currencyCode)}</td>
                              <td className="px-4 py-3 text-right font-semibold text-slate-900">{formatReportMoney(row.closingCredit, currencyCode)}</td>
                            </tr>
                          ))}
                          <tr className="bg-slate-50 font-bold border-t-2 border-slate-200">
                            <td colSpan={6} className="px-4 py-4 text-right text-slate-700 uppercase tracking-wider text-xs">Total Closing Balance</td>
                            <td className="px-4 py-4 text-right text-lg text-emerald-600">{formatReportMoney(totalDebit, currencyCode)}</td>
                            <td className="px-4 py-4 text-right text-lg text-rose-600">{formatReportMoney(totalCredit, currencyCode)}</td>
                          </tr>
                        </>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            
            {/* Aging Report */}
            {activeReportObj?.type === "aging" && (
              <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm text-slate-600">
                    <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                      <tr>
                        <th className="px-6 py-4">{activeReportObj.apiType === 'CUSTOMER' ? 'Customer' : 'Vendor'}</th>
                        <th className="px-6 py-4 text-right">Current</th>
                        <th className="px-6 py-4 text-right">0-30 Days</th>
                        <th className="px-6 py-4 text-right">31-60 Days</th>
                        <th className="px-6 py-4 text-right">61-90 Days</th>
                        <th className="px-6 py-4 text-right">Over 90 Days</th>
                        <th className="px-6 py-4 text-right text-slate-900 font-bold">Total Balance</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {loading ? (
                        <tr><td colSpan={7} className="px-6 py-12 text-center text-slate-400">Loading data...</td></tr>
                      ) : agingData.length === 0 ? (
                        <tr><td colSpan={7} className="px-6 py-12 text-center text-slate-400">No overdue balances found.</td></tr>
                      ) : (
                        agingData.map((row) => (
                          <tr key={row.partnerId} className="hover:bg-slate-50/50">
                            <td className="px-6 py-4 font-medium text-slate-900">{row.partnerName}</td>
                            <td className="px-6 py-4 text-right">{formatReportMoney(row.currentBalance, currencyCode)}</td>
                            <td className="px-6 py-4 text-right">{formatReportMoney(row.days30, currencyCode)}</td>
                            <td className="px-6 py-4 text-right">{formatReportMoney(row.days60, currencyCode)}</td>
                            <td className="px-6 py-4 text-right">{formatReportMoney(row.days90, currencyCode)}</td>
                            <td className="px-6 py-4 text-right text-red-500">{formatReportMoney(row.daysOver90, currencyCode)}</td>
                            <td className="px-6 py-4 text-right font-bold text-slate-900">{formatReportMoney(row.totalBalance, currencyCode)}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                    {!loading && agingData.length > 0 && (
                        <tfoot className="bg-slate-50/80 border-t border-slate-200">
                            <tr>
                                <td className="px-6 py-4 font-bold text-slate-900">Totals</td>
                                <td className="px-6 py-4 text-right font-bold">{formatReportMoney(agingData.reduce((sum, row) => sum + Number(row.currentBalance || 0), 0), currencyCode)}</td>
                                <td className="px-6 py-4 text-right font-bold">{formatReportMoney(agingData.reduce((sum, row) => sum + Number(row.days30 || 0), 0), currencyCode)}</td>
                                <td className="px-6 py-4 text-right font-bold">{formatReportMoney(agingData.reduce((sum, row) => sum + Number(row.days60 || 0), 0), currencyCode)}</td>
                                <td className="px-6 py-4 text-right font-bold">{formatReportMoney(agingData.reduce((sum, row) => sum + Number(row.days90 || 0), 0), currencyCode)}</td>
                                <td className="px-6 py-4 text-right font-bold text-red-600">{formatReportMoney(agingData.reduce((sum, row) => sum + Number(row.daysOver90 || 0), 0), currencyCode)}</td>
                                <td className="px-6 py-4 text-right font-bold text-slate-900 text-lg">{formatReportMoney(agingData.reduce((sum, row) => sum + Number(row.totalBalance || 0), 0), currencyCode)}</td>
                            </tr>
                        </tfoot>
                    )}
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
                currencyCode={currencyCode} 
              />
            )}

          </div>
        </div>
      </div>
    </div>
  );
}
