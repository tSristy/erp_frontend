"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  fetchDailySalesReport,
  fetchCustomerSalesReport,
  fetchProductSalesReport,
  fetchWarehouseSalesReport,
  fetchSalespersonReport,
  fetchProfitabilityReport,
} from "@/services/sales/sales-report-service";
import { DataTable, type Column } from "@/components/ui/DataTable";
import OperationalReportActions from "@/components/reports/OperationalReportActions";
import { Calendar, Users, Package, Home, UserCheck, DollarSign, BarChart2, Search, ChevronDown, Filter } from "lucide-react";
import { fetchMenusAction } from "@/app/actions";
import * as Icons from "lucide-react";

export type ReportFilter = {
  startDate?: string;
  endDate?: string;
};

const REPORT_CONFIGS: Record<string, any> = {
  "daily": { fetcher: fetchDailySalesReport },
  "customer": { fetcher: fetchCustomerSalesReport },
  "product": { fetcher: fetchProductSalesReport },
  "warehouse": { fetcher: fetchWarehouseSalesReport },
  "salesperson": {
    fetcher: fetchSalespersonReport,
    columns: [
      { header: "Salesperson ID", key: "salespersonId" },
      { header: "Salesperson Name", key: "salespersonName" },
      { header: "Invoice Count", key: "invoiceCount" },
      { header: "Total Revenue", key: "totalRevenue" },
    ],
  },
  "profitability": { fetcher: fetchProfitabilityReport },
};

const SALES_QUANTITY_KEYS = new Set([
  "totalQuantity",
  "quantity",
  "qty",
  "invoiceCount",
  "orderCount",
  "count",
]);

const SALES_VALUE_KEYS = new Set([
  "totalRevenue",
  "totalDiscounts",
  "totalCost",
  "grossProfit",
  "netProfit",
  "totalAmount",
  "totalValue",
  "vatTotal",
  "taxTotal",
  "amount",
  "revenue",
  "profit",
  "cost",
]);

function isExcludedSalesTotalKey(key: string): boolean {
  const lower = key.toLowerCase();
  return (
    lower === "id" ||
    lower.endsWith("id") ||
    lower.includes("date") ||
    lower.includes("margin") ||
    lower.includes("percent") ||
    lower.includes("rate") ||
    lower.includes("unitprice") ||
    lower.includes("unitcost") ||
    lower.includes("average")
  );
}

function classifySalesSummableKey(key: string): "quantity" | "value" | null {
  if (isExcludedSalesTotalKey(key)) return null;
  if (SALES_QUANTITY_KEYS.has(key)) return "quantity";
  if (SALES_VALUE_KEYS.has(key)) return "value";
  const lower = key.toLowerCase();
  if (lower.includes("qty") || lower.includes("quantity") || lower.includes("count")) return "quantity";
  if (
    lower.includes("revenue") ||
    lower.includes("amount") ||
    lower.includes("value") ||
    lower.includes("cost") ||
    lower.includes("profit") ||
    lower.includes("discount") ||
    lower.includes("tax") ||
    lower.includes("vat")
  ) {
    return "value";
  }
  return null;
}

function formatSalesTotalNumber(val: number, kind: "quantity" | "value") {
  return val.toLocaleString(undefined, {
    minimumFractionDigits: kind === "value" ? 2 : 0,
    maximumFractionDigits: 2,
  });
}

function formatSalesHeaderLabel(key: string) {
  return key
    .replace(/([A-Z])/g, " $1")
    .trim()
    .replace(/^./, (str) => str.toUpperCase());
}

export default function SalesReportsPage() {
  const [reportTabs, setReportTabs] = useState<any[]>([]);
  const [menusLoaded, setMenusLoaded] = useState(false);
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
    let cancelled = false;

    fetchMenusAction("sales")
      .then((menus) => {
        if (cancelled) return;
        const reportMenus = Array.isArray(menus)
          ? menus.filter((m: any) => m.isReportMenu)
          : [];

        const tabs = reportMenus
          .map((menu: any) => {
            const id = menu.path?.split("/").pop() || "";
            const config = REPORT_CONFIGS[id];
            if (!config) return null;
            const Icon = (Icons as any)[menu.icon] || Icons.FileText;
            return { id, name: menu.name, icon: Icon, path: menu.path, ...config };
          })
          .filter(Boolean);

        setReportTabs(tabs);
        setActiveTab((current) =>
          tabs.some((t: any) => t.id === current) ? current : tabs[0]?.id || "",
        );
        setMenusLoaded(true);
      })
      .catch((error) => {
        console.error("Failed to load sales report menus:", error);
        if (!cancelled) {
          setReportTabs([]);
          setActiveTab("");
          setMenusLoaded(true);
        }
      });

    return () => {
      cancelled = true;
    };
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
          throw new Error(`No frontend report fetcher is configured for ${activeReport.name}.`);
        }
        const result = await activeReport.fetcher(requestedFilters.startDate, requestedFilters.endDate);
        if (requestId !== requestIdRef.current) return;

        if (activeReport.columns) {
          const configuredColumns = activeReport.columns.map((col: any) => {
            const summableKind = classifySalesSummableKey(String(col.key));
            return {
              ...col,
              render: col.render || ((row: any) => {
                const val = row[col.key];
                const lowerKey = String(col.key).toLowerCase();
                if (typeof val === 'number' && !lowerKey.includes('date') && !lowerKey.endsWith('id') && lowerKey !== 'id') {
                  return (
                    <span className="font-medium text-slate-800 tabular-nums">
                      {val.toLocaleString(undefined, {
                        minimumFractionDigits: summableKind === "value" ? 2 : 0,
                        maximumFractionDigits: 2,
                      })}
                    </span>
                  );
                }
                if (lowerKey.includes('date') && val) {
                  return <span className="text-slate-600">{new Date(val).toLocaleDateString()}</span>;
                }
                return <span className="text-slate-700">{val ?? '-'}</span>;
              })
            };
          });
          setColumns(configuredColumns);
        } else if (result && result.length > 0) {
          const firstRow = result[0];
          const dynamicColumns = Object.keys(firstRow).map(key => {
            const summableKind = classifySalesSummableKey(key);
            const lowerKey = key.toLowerCase();
            return {
              header: formatSalesHeaderLabel(key),
              key: key,
              render: (row: any) => {
                const val = row[key];
                if (typeof val === 'number' && !lowerKey.includes('date') && !lowerKey.endsWith('id') && lowerKey !== 'id') {
                  return (
                    <span className="font-medium text-slate-800 tabular-nums">
                      {val.toLocaleString(undefined, {
                        minimumFractionDigits: summableKind === "value" ? 2 : 0,
                        maximumFractionDigits: 2,
                      })}
                    </span>
                  );
                }
                if (lowerKey.includes('date') && val) {
                  return <span className="text-slate-600">{new Date(val).toLocaleDateString()}</span>;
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
      setErrorMessage(error instanceof Error ? error.message : "Failed to fetch sales report data.");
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
      return {
        cards: [] as { key: string; label: string; value: number; kind: "quantity" | "value" }[],
        footerRow: undefined as Record<string, React.ReactNode> | undefined,
      };
    }

    const cards: { key: string; label: string; value: number; kind: "quantity" | "value" }[] = [];
    const footerRow: Record<string, React.ReactNode> = {};

    for (const col of columns) {
      const colKey = String(col.key);
      const kind = classifySalesSummableKey(colKey);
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
        const headerLabel = typeof col.header === "string" ? col.header : formatSalesHeaderLabel(colKey);
        const cardLabel = headerLabel.toLowerCase().startsWith("total ")
          ? headerLabel
          : `Total ${headerLabel}`;
        cards.push({ key: colKey, label: cardLabel, value: sum, kind });
        footerRow[colKey] = (
          <span className="font-extrabold text-slate-900">
            {formatSalesTotalNumber(sum, kind)}
          </span>
        );
      }
    }

    return {
      cards,
      footerRow: Object.keys(footerRow).length > 0 ? footerRow : undefined,
    };
  }, [data, columns]);

  const activeReportObj = reportTabs.find(t => t.id === activeTab) || reportTabs[0];
  const ActiveIcon = activeReportObj?.icon || Icons.FileText;
  if (!menusLoaded) return <div className="p-10 text-sm text-slate-500">Loading reports...</div>;
  if (!activeReportObj) {
    return (
      <div className="p-10">
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm font-medium text-amber-800">
          No sales reports are available for your assigned permissions. Assign <code>SALES_REPORT_READ</code> to your role to access Sales Reports.
        </div>
      </div>
    );
  }

  // Client-side pagination
  const paginatedData = data.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
  const totalPages = Math.max(1, Math.ceil(data.length / itemsPerPage));
  const reportIsCurrent = Boolean(generatedInfo?.reportId === activeTab);
  const filtersChanged = Boolean(reportIsCurrent && JSON.stringify(generatedInfo?.filters) !== JSON.stringify(filters));
  const printableFilters = [
    { label: "Start Date", value: generatedInfo?.filters.startDate || "All dates" },
    { label: "End Date", value: generatedInfo?.filters.endDate || "All dates" },
  ];

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mx-auto max-w-7xl">

        {/* Header with Searchable Report Selector Parallel to Title  */}
        <div className="mb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">Sales Reports</h1>
            <p className="text-xs font-medium text-slate-500">Real-time revenue, performance, and profitability insights.</p>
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
          <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
            {errorMessage}
          </div>
        )}

        {/* Filters */}
        <div className="bg-white p-5 rounded-2xl shadow-sm mb-6 flex flex-wrap items-end gap-4 border border-slate-100">
          <div className="flex-1 min-w-[150px]">
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Start Date</label>
            <input
              type="date"
              className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-slate-400 bg-slate-50/50"
              onChange={(e) => handleFilterChange('startDate', e.target.value)}
              value={filters.startDate || ""}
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
                  section: "Sales",
                  title: activeReportObj.name,
                  fields: columns.map(col => ({
                    key: String(col.key),
                    label: typeof col.header === "string" ? col.header : formatSalesHeaderLabel(String(col.key)),
                    kind: classifySalesSummableKey(String(col.key)),
                  })),
                  rows: data,
                  totals: reportTotals.cards,
                  filters: printableFilters,
                  generatedAt: generatedInfo.generatedAt,
                } : null}
                disabled={loading || !reportIsCurrent || filtersChanged}
                companyScope="current"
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
                          {formatSalesTotalNumber(card.value, card.kind)}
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
          </div>
        </div>
      </div>
    </div>
  );
}
