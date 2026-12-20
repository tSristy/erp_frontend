"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  getMovementRegister,
  getInventoryStock,
  getInventoryAging,
  getInventoryValuation,
  getCurrentStockSerialNo,
  getSerialMovementReport,
  getPurchaseSummary,
  ReportFilter
} from "@/services/inventory/inventory-report-service";
import { DataTable, type Column } from "@/components/ui/DataTable";
import OperationalReportActions from "@/components/reports/OperationalReportActions";
import { BarChart2, Package, Clock, DollarSign, Target, Receipt, Filter, Search, ChevronDown } from "lucide-react";
import { api } from "@/utils/api.service";
import { fetchMenusAction } from "@/app/actions";
import * as Icons from "lucide-react";

const REPORT_CONFIGS: Record<string, any> = {
  "stock": { fetcher: getInventoryStock },
  "movement": { fetcher: getMovementRegister },
  "aging": { fetcher: getInventoryAging },
  "valuation": { fetcher: getInventoryValuation },
  "serial": { fetcher: getCurrentStockSerialNo },
  "serial-movements": { fetcher: getSerialMovementReport },
  "purchase": { fetcher: getPurchaseSummary },
};

const SERIAL_MOVEMENT_TYPES = [
  { value: "OPENING", label: "Opening Stock" },
  { value: "GRN", label: "Goods Receipt (GRN)" },
  { value: "ISSUE", label: "Issue" },
  { value: "TRANSFER_IN", label: "Transfer In" },
  { value: "TRANSFER_OUT", label: "Transfer Out" },
  { value: "ADJUSTMENT_IN", label: "Adjustment In" },
  { value: "ADJUSTMENT_OUT", label: "Adjustment Out" },
  { value: "SALES", label: "Sales / Delivery" },
  { value: "SALES_RETURN", label: "Sales Return" },
  { value: "PURCHASE_RETURN", label: "Purchase Return" },
  { value: "PRODUCTION_RECEIVE", label: "Production Receive" },
  { value: "PRODUCTION_ISSUE", label: "Production Issue" },
];

const QUANTITY_KEYS = new Set([
  "quantity",
  "totalQuantity",
  "qtyIn",
  "qtyOut",
  "remainingQty",
  "qty",
]);

const VALUE_KEYS = new Set([
  "totalValue",
  "totalAmount",
  "totalCost",
  "amount",
  "value",
]);

function isExcludedTotalKey(key: string): boolean {
  const lower = key.toLowerCase();
  return (
    lower === "id" ||
    lower.endsWith("id") ||
    lower.includes("date") ||
    lower.includes("age") ||
    lower.includes("averagecost") ||
    lower.includes("avgcost") ||
    lower.includes("unitcost") ||
    lower.includes("unitprice") ||
    lower.includes("rate") ||
    lower.includes("balanceqty") ||
    lower.includes("balancecost")
  );
}

function classifySummableKey(key: string): "quantity" | "value" | null {
  if (isExcludedTotalKey(key)) return null;
  if (QUANTITY_KEYS.has(key)) return "quantity";
  if (VALUE_KEYS.has(key)) return "value";
  const lower = key.toLowerCase();
  if (lower.includes("qty") || lower.includes("quantity")) return "quantity";
  if (
    lower.includes("value") ||
    lower.includes("amount") ||
    lower.includes("cost") ||
    lower.includes("revenue") ||
    lower.includes("profit") ||
    lower.includes("discount") ||
    lower.includes("tax") ||
    lower.includes("vat")
  ) {
    return "value";
  }
  return null;
}

function formatTotalNumber(val: number, kind: "quantity" | "value") {
  return val.toLocaleString(undefined, {
    minimumFractionDigits: kind === "value" ? 2 : 0,
    maximumFractionDigits: 2,
  });
}

function formatHeaderLabel(key: string) {
  return key
    .replace(/([A-Z])/g, " $1")
    .trim()
    .replace(/^./, (str) => str.toUpperCase());
}

export default function InventoryReportsPage() {
  const [reportTabs, setReportTabs] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState("");
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [columns, setColumns] = useState<Column<any>[]>([]);
  const [errorMessage, setErrorMessage] = useState("");
  const [generatedInfo, setGeneratedInfo] = useState<{ reportId: string; filters: ReportFilter; generatedAt: string } | null>(null);
  const requestIdRef = useRef(0);

  // searchable dropdown state for reports
  const [isReportDropdownOpen, setIsReportDropdownOpen] = useState(false);
  const [reportSearchQuery, setReportSearchQuery] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Filters state
  const [filters, setFilters] = useState<ReportFilter>({});
  const [companies, setCompanies] = useState<any[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [locations, setLocations] = useState<any[]>([]);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 20;


  // Close dropdown when clicking outside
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
    // Fetch filter lookups
    api.get("/api/v1/organization/companies?size=100").then(res => {
      if (res.success) {
        // Handle paginated response structure from CompanyController
        setCompanies(res.data.content || res.data || []);
      }
    });
    api.get("/api/v1/inventory/warehouses").then(res => {
      if (res.success) {
        setWarehouses(res.data || []);
      }
    });
    api.get("/api/v1/inventory/locations").then(res => {
      if (res.success) {
        setLocations(res.data?.content || res.data || []);
      }
    });
  }, []);

  useEffect(() => {
    fetchMenusAction('inventory').then(menus => {
      const reportMenus = menus.filter((m: any) => m.isReportMenu);
      const tabs = reportMenus.map((m: any) => {
        const id = m.path.split('/').pop() || '';
        const config = REPORT_CONFIGS[id] || {};
        const Icon = (Icons as any)[m.icon] || Icons.FileText;
        return { id, name: m.name, icon: Icon, path: m.path, ...config };
      });
      setReportTabs(tabs);
      if (tabs.length > 0) {
        setActiveTab(tabs[0].id);
      }
    });
  }, []);

  useEffect(() => {
    if(activeTab) fetchReportData();
  }, [activeTab]);

  const fetchReportData = async () => {
    const requestId = ++requestIdRef.current;
    const requestedFilters = { ...filters };
    const requestedReportId = activeTab;
    setLoading(true);
    setCurrentPage(1);
    setErrorMessage("");
    try {
      const activeReport = reportTabs.find(t => t.id === requestedReportId);
      if (activeReport) {
        if (typeof activeReport.fetcher !== "function") {
          throw new Error(`This report is not configured: ${activeReport.name}`);
        }
        const rawResult = await activeReport.fetcher(requestedFilters);
        const result = (rawResult || []).map((row: any) => {
          if (
            requestedReportId === "aging" &&
            row &&
            row.totalValue === undefined &&
            row.remainingQty !== undefined &&
            row.unitCost !== undefined
          ) {
            return {
              ...row,
              totalValue: Number(row.remainingQty || 0) * Number(row.unitCost || 0),
            };
          }
          return row;
        });

        // Ignore a slow result if the user already generated/switched to another report.
        if (requestId !== requestIdRef.current) return;
        // Dynamically build columns based on the first row of data
        if (result && result.length > 0) {
          const firstRow = result[0];
          const dynamicColumns = Object.keys(firstRow).map(key => {
            const lowerKey = key.toLowerCase();
            const isIdCol = lowerKey === "id" || lowerKey.endsWith("id");
            const summableKind = classifySummableKey(key);
            return {
              header: formatHeaderLabel(key),
              key: key,
              render: (row: any) => {
                const val = row[key];
                const numVal = typeof val === "number" ? val : (val !== null && val !== "" && summableKind ? Number(val) : NaN);
                if (!isIdCol && lowerKey.includes("date") === false && typeof val === "number") {
                  return (
                    <span className="font-medium text-slate-800 tabular-nums">
                      {val.toLocaleString(undefined, {
                        minimumFractionDigits: summableKind === "value" ? 2 : 0,
                        maximumFractionDigits: 2,
                      })}
                    </span>
                  );
                }
                if (!isIdCol && lowerKey.includes("date") === false && summableKind && Number.isFinite(numVal)) {
                  return (
                    <span className="font-medium text-slate-800 tabular-nums">
                      {formatTotalNumber(numVal, summableKind)}
                    </span>
                  );
                }
                if (lowerKey.includes('date') && val) {
                  const formattedDate = lowerKey === "transactiondate"
                    ? new Date(val).toLocaleString()
                    : new Date(val).toLocaleDateString();
                  return <span className="text-slate-600">{formattedDate}</span>;
                }
                return <span className="text-slate-700">{val ?? '-'}</span>;
              }
            };
          });
          setColumns(dynamicColumns);
        } else {
          setColumns([]);
        }

        setData(result || []);
        setGeneratedInfo({ reportId: requestedReportId, filters: requestedFilters, generatedAt: new Date().toISOString() });
      }
    } catch (error) {
      if (requestId !== requestIdRef.current) return;
      console.error("Failed to fetch report", error);
      setData([]);
      setColumns([]);
      setGeneratedInfo(null);
      setErrorMessage(error instanceof Error ? error.message : "Unable to generate inventory report.");
    } finally {
      if (requestId === requestIdRef.current) setLoading(false);
    }
  };

  const handleFilterChange = (key: keyof ReportFilter, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined }));
  };

  const filteredReportTabs = reportTabs.filter(tab =>
    tab.name.toLowerCase().includes(reportSearchQuery.toLowerCase())
  );

  const reportTotals = useMemo(() => {
    if (!data.length || !columns.length) {
      return { cards: [] as { key: string; label: string; value: number; kind: "quantity" | "value" }[], footerRow: undefined as Record<string, React.ReactNode> | undefined };
    }

    const cards: { key: string; label: string; value: number; kind: "quantity" | "value" }[] = [];
    const footerRow: Record<string, React.ReactNode> = {};

    for (const col of columns) {
      const colKey = String(col.key);
      const kind = classifySummableKey(colKey);
      if (!kind) continue;

      let sum = 0;
      let hasNumeric = false;
      for (const row of data) {
        const raw = row?.[colKey];
        if (raw === null || raw === undefined || raw === "") continue;
        const n = Number(raw);
        if (Number.isFinite(n)) {
          sum += n;
          hasNumeric = true;
        }
      }

      if (hasNumeric) {
        const headerLabel = typeof col.header === "string" ? col.header : formatHeaderLabel(colKey);
        const cardLabel = headerLabel.toLowerCase().startsWith("total ")
          ? headerLabel
          : `Total ${headerLabel}`;
        cards.push({ key: colKey, label: cardLabel, value: sum, kind });
        footerRow[colKey] = (
          <span className="font-extrabold text-slate-900">
            {formatTotalNumber(sum, kind)}
          </span>
        );
      }
    }

    // For serial-number stock report (1 unit per row), include total quantity
    if (activeTab === "serial" && cards.length === 0) {
      cards.push({ key: "serialCount", label: "Total Quantity (In-Stock Serials)", value: data.length, kind: "quantity" });
      if (columns[0]) {
        footerRow[String(columns[0].key)] = (
          <span className="font-extrabold text-slate-900">
            Total Qty: {data.length.toLocaleString()}
          </span>
        );
      }
    }

    // For serial movements report, include total movement count and unique serial count
    if (activeTab === "serial-movements" && cards.length === 0) {
      const uniqueSerials = new Set(data.map((row) => row?.serialNo).filter(Boolean)).size;
      cards.push({ key: "serialMovementCount", label: "Total Serial Movements", value: data.length, kind: "quantity" });
      cards.push({ key: "uniqueSerialCount", label: "Unique Serial Numbers", value: uniqueSerials, kind: "quantity" });
      if (columns[0]) {
        footerRow[String(columns[0].key)] = (
          <span className="font-extrabold text-slate-900">
            Total Movements: {data.length.toLocaleString()}
          </span>
        );
      }
    }

    return {
      cards,
      footerRow: Object.keys(footerRow).length > 0 ? footerRow : undefined,
    };
  }, [data, columns, activeTab]);

  const activeReportObj = reportTabs.find(t => t.id === activeTab) || reportTabs[0];
  const ActiveIcon = activeReportObj?.icon || Icons.FileText;
  if (!activeReportObj) return <div className="p-10">Loading reports...</div>;

  // Client-side pagination
  const paginatedData = data.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
  const totalPages = Math.max(1, Math.ceil(data.length / itemsPerPage));
  const reportIsCurrent = Boolean(generatedInfo?.reportId === activeTab);
  const filtersChanged = Boolean(reportIsCurrent && JSON.stringify(generatedInfo?.filters) !== JSON.stringify(filters));
  const exportFilters = generatedInfo?.filters || {};
  const selectedCompany = companies.find(c => String(c.id) === String(exportFilters.companyId ?? ""));
  const selectedWarehouse = warehouses.find(w => String(w.id) === String(exportFilters.warehouseId ?? ""));
  const selectedLocation = locations.find(l => String(l.id) === String(exportFilters.locationId ?? ""));
  const printableFilters = [
    { label: "Company", value: selectedCompany?.name || (exportFilters.companyId ? String(exportFilters.companyId) : "All Companies") },
    { label: "Warehouse", value: selectedWarehouse?.name || (exportFilters.warehouseId ? String(exportFilters.warehouseId) : "All Warehouses") },
    { label: "Location", value: selectedLocation?.name || (exportFilters.locationId ? String(exportFilters.locationId) : "All Locations") },
    ...(activeTab === "serial-movements"
      ? [
          { label: "Movement Type", value: exportFilters.transactionType || "All Movements" },
          { label: "Serial No", value: exportFilters.serialNo || "All Serials" },
        ]
      : []),
    { label: "Start / As Of", value: exportFilters.startDate || exportFilters.asOfDate || "" },
    { label: "End Date", value: exportFilters.endDate || "" },
  ];

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mx-auto max-w-7xl">

        {/* Header with Searchable Report Selector Parallel to Title  */}
        <div className="mb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">Inventory Reports</h1>
            <p className="text-xs font-medium text-slate-500">Real-time insights and analytics for your supply chain.</p>
          </div>

          {/* Searchable Report Selector Dropdown */}
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setIsReportDropdownOpen(!isReportDropdownOpen)}
              className="flex items-center justify-between gap-3 bg-slate-900 hover:bg-slate-800  border border-slate-200 px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-50 transition-all min-w-[240px]"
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

        {errorMessage && (
          <div role="alert" className="mb-5 rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700">{errorMessage}</div>
        )}
        {/* Filters */}
        <div className="bg-white p-5 rounded-2xl shadow-sm mb-6 flex flex-wrap items-end gap-4">
          <div className="flex-1 min-w-[200px]">
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5"><Filter size={12} /> Company</label>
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
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Warehouse</label>
            <select
              className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-slate-400 bg-slate-50/50"
              onChange={(e) => {
                handleFilterChange('warehouseId', e.target.value);
                handleFilterChange('locationId', undefined);
              }}
              value={filters.warehouseId || ""}
            >
              <option value="">All Warehouses</option>
              {warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
          </div>
          <div className="flex-1 min-w-[180px]">
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Bin / Location</label>
            <select
              className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-slate-400 bg-slate-50/50"
              onChange={(e) => handleFilterChange('locationId', e.target.value)}
              value={filters.locationId || ""}
            >
              <option value="">All Bins / Locations</option>
              {locations
                .filter(l => !filters.warehouseId || String(l.warehouseId ?? l.warehouse?.id ?? "") === String(filters.warehouseId))
                .map(l => (
                  <option key={l.id} value={l.id}>
                    {l.code ? `${l.code} — ${l.name}` : l.name}
                  </option>
                ))}
            </select>
          </div>
          {activeTab === "serial-movements" && (
            <>
              <div className="flex-1 min-w-[180px]">
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Movement Type</label>
                <select
                  className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-slate-400 bg-slate-50/50"
                  onChange={(e) => handleFilterChange('transactionType', e.target.value)}
                  value={filters.transactionType || ""}
                >
                  <option value="">All Movement Types</option>
                  {SERIAL_MOVEMENT_TYPES.map((mt) => (
                    <option key={mt.value} value={mt.value}>{mt.label}</option>
                  ))}
                </select>
              </div>
              <div className="flex-1 min-w-[180px]">
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Serial No</label>
                <input
                  type="text"
                  placeholder="Search serial no..."
                  className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-slate-400 bg-slate-50/50"
                  onChange={(e) => handleFilterChange('serialNo', e.target.value)}
                  value={filters.serialNo || ""}
                />
              </div>
            </>
          )}
          <div className="flex-1 min-w-[150px]">
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Start Date / As Of</label>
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
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">End Date</label>
            <input
              type="date"
              className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-slate-400 bg-slate-50/50"
              onChange={(e) => handleFilterChange('endDate', e.target.value)}
              value={filters.endDate || ""}
            />
          </div>

          <button
            onClick={fetchReportData}
            className="rounded-lg bg-slate-900 px-5 py-2 mb-1 text-sm font-semibold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700 hover:cursor-pointer"
          >
            Generate
          </button>
        </div>
        
        <div className="flex gap-6">
          {/* Data Table Area */}
          <div className="flex-1 min-w-0">
            {/* <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden"> */}
            <div className="py-3 mb-5 border-b border-slate-100 bg-white flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
              <div>
                <h2 className="text-lg font-semibold tracking-tight text-slate-900 flex flex-wrap items-center gap-2">
                  {activeReportObj.name}
                  <span className="text-xs font-bold bg-slate-900 text-slate-200 px-2 py-1 rounded-full">{data.length} records</span>
                </h2>
                {filtersChanged && <p className="mt-1 text-xs text-amber-700">Filters changed. Click Generate again before printing or downloading.</p>}
              </div>
              <OperationalReportActions
                report={reportIsCurrent && generatedInfo ? {
                  section: "Inventory",
                  title: activeReportObj.name,
                  fields: columns.map(col => ({
                    key: String(col.key),
                    label: typeof col.header === "string" ? col.header : formatHeaderLabel(String(col.key)),
                    kind: classifySummableKey(String(col.key)),
                  })),
                  rows: data,
                  totals: reportTotals.cards,
                  filters: printableFilters,
                  generatedAt: generatedInfo.generatedAt,
                } : null}
                disabled={loading || !reportIsCurrent || filtersChanged}
                companyScope={exportFilters.companyId ? "selected" : "all"}
                selectedCompanyId={exportFilters.companyId}
                fallbackCompanyName={selectedCompany?.name}
              />
            </div>
            {loading ? (
              <div className="flex justify-center items-center h-64 text-slate-400 text-sm font-medium">
                <div className="animate-pulse flex items-center gap-2">
                  <div className="w-4 h-4 border border-slate-100 rounded-2xl bg-white shadow-sm animate-spin"></div>
                  Generating report...
                </div>
              </div>
            ) : data.length === 0 ? (
              <div className="flex flex-col border border-slate-100 rounded-2xl bg-white shadow-sm justify-center items-center h-64 text-slate-400">
                <BarChart2 size={48} className="mb-4 text-slate-200" strokeWidth={1} />
                <p className="text-sm font-medium text-slate-500">No data found for the selected criteria.</p>
              </div>
            ) : (
              <>
                {reportTotals.cards.length > 0 && (
                  <div className="mb-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {reportTotals.cards.map((card) => (
                      <div
                        key={card.key}
                        className="rounded-2xl border border-slate-100 bg-slate-50/70 px-5 py-4 shadow-sm"
                      >
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          {card.label}
                        </p>
                        <p className="mt-1 text-xl font-bold tracking-tight text-slate-900 tabular-nums">
                          {formatTotalNumber(card.value, card.kind)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
                <DataTable
                  columns={columns}
                  data={paginatedData}
                  currentPage={currentPage}
                  totalPages={totalPages}
                  onPageChange={setCurrentPage}
                  totalItems={data.length}
                  itemsPerPage={itemsPerPage}
                  footerRow={reportTotals.footerRow}
                  footerLabel="Grand Total"
                />
              </>
            )}
            {/* </div> */}
          </div>
        </div>
      </div>
    </div>
  );
}

