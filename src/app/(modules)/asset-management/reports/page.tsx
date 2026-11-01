"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRightLeft,
  BarChart2,
  Box,
  ChevronDown,
  FileText,
  PieChart,
  Search,
  Trash2,
  TrendingDown,
} from "lucide-react";
import * as Icons from "lucide-react";
import { fetchMenusAction } from "@/app/actions";
import ListToolbar from "@/components/ui/ListToolbar";
import { DataTable, type Column } from "@/components/ui/DataTable";
import {
  fetchAssetCategories,
  fetchAssetDisposals,
  fetchAssetTransfers,
  fetchDepreciationEntries,
  fetchFixedAssets,
} from "@/services/asset-management/asset-management-service";

export type ReportFilter = {
  startDate?: string;
  endDate?: string;
};

type ReportRow = { id: string | number } & Record<string, string | number | null | undefined>;

type ReportTab = {
  id: string;
  name: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  fetcher: (startDate?: string, endDate?: string) => Promise<ReportRow[]>;
};

function withinDateRange(
  dateStr: string | undefined,
  startDate?: string,
  endDate?: string,
): boolean {
  if (!startDate && !endDate) return true;
  const normalized = (dateStr || "").slice(0, 10);
  if (!normalized) return false;
  if (startDate && normalized < startDate) return false;
  if (endDate && normalized > endDate) return false;
  return true;
}

async function fetchAssetRegisterReport(
  startDate?: string,
  endDate?: string,
): Promise<ReportRow[]> {
  const assets = await fetchFixedAssets();
  return assets
    .filter((a) => withinDateRange(a.purchaseDate || a.inServiceDate, startDate, endDate))
    .map((a) => ({
      id: a.id,
      assetCode: a.assetCode,
      assetName: a.name,
      category: a.categoryName || "Uncategorized",
      serialNo: a.serialNumber || "—",
      custodian: a.assignedEmployeeName || "Unassigned",
      department: a.departmentName || "—",
      locationBranch: a.locationName || "—",
      purchaseDate: a.purchaseDate || "—",
      purchaseCost: Number(a.purchaseCost || 0),
      accumulatedDepreciation: Number(a.accumulatedDepreciation || 0),
      netBookValue: Number(a.currentBookValue || 0),
      status: a.status,
    }));
}

async function fetchDepreciationScheduleReport(
  startDate?: string,
  endDate?: string,
): Promise<ReportRow[]> {
  const entries = await fetchDepreciationEntries();
  return entries
    .filter((e) => withinDateRange(e.periodDate, startDate, endDate))
    .map((e) => ({
      id: e.id,
      entryNumber: e.entryNumber,
      periodDate: e.periodDate,
      assetCode: e.assetCode || `Asset #${e.assetId}`,
      assetName: e.assetName || "—",
      depreciationAmount: Number(e.depreciationAmount || 0),
      accumulatedDepreciationAfter: Number(e.accumulatedDepreciationAfter || 0),
      bookValueAfter: Number(e.bookValueAfter || 0),
      status: e.status,
      remarks: e.remarks || "—",
    }));
}

async function fetchAssetTransfersReport(
  startDate?: string,
  endDate?: string,
): Promise<ReportRow[]> {
  const transfers = await fetchAssetTransfers();
  return transfers
    .filter((t) => withinDateRange(t.transferDate, startDate, endDate))
    .map((t) => ({
      id: t.id,
      transferNumber: t.transferNumber,
      transferDate: t.transferDate,
      assetCode: t.assetCode || `Asset #${t.assetId}`,
      assetName: t.assetName || "—",
      fromCustodian: t.fromEmployeeName || "Unassigned",
      fromLocation: [t.fromDepartmentName, t.fromLocation].filter(Boolean).join(" · ") || "—",
      toCustodian: t.toEmployeeName || "Unassigned",
      toLocation: [t.toDepartmentName, t.toLocation].filter(Boolean).join(" · ") || "—",
      reason: t.reason || "—",
      status: t.status,
    }));
}

async function fetchAssetDisposalsReport(
  startDate?: string,
  endDate?: string,
): Promise<ReportRow[]> {
  const disposals = await fetchAssetDisposals();
  return disposals
    .filter((d) => withinDateRange(d.disposalDate, startDate, endDate))
    .map((d) => ({
      id: d.id,
      disposalNumber: d.disposalNumber,
      disposalDate: d.disposalDate,
      assetCode: d.assetCode || `Asset #${d.assetId}`,
      assetName: d.assetName || "—",
      disposalType: d.disposalType,
      bookValueAtDisposal: Number(d.bookValueAtDisposal || 0),
      saleProceeds: Number(d.saleAmount || 0),
      gainOrLoss: Number(d.gainLossAmount || 0),
      buyerName: d.buyerName || "—",
      status: d.status,
    }));
}

async function fetchCategoryValuationReport(
  startDate?: string,
  endDate?: string,
): Promise<ReportRow[]> {
  const [assets, categories] = await Promise.all([
    fetchFixedAssets(),
    fetchAssetCategories(),
  ]);
  const filtered = assets.filter((a) =>
    withinDateRange(a.purchaseDate || a.inServiceDate, startDate, endDate),
  );

  const grouped = new Map<
    string,
    {
      categoryName: string;
      assetCount: number;
      activeCount: number;
      totalPurchaseCost: number;
      totalAccumulatedDep: number;
      totalNetBookValue: number;
    }
  >();

  for (const cat of categories) {
    grouped.set(cat.name, {
      categoryName: cat.name,
      assetCount: 0,
      activeCount: 0,
      totalPurchaseCost: 0,
      totalAccumulatedDep: 0,
      totalNetBookValue: 0,
    });
  }

  for (const asset of filtered) {
    const key = asset.categoryName || "Uncategorized";
    const existing = grouped.get(key) || {
      categoryName: key,
      assetCount: 0,
      activeCount: 0,
      totalPurchaseCost: 0,
      totalAccumulatedDep: 0,
      totalNetBookValue: 0,
    };
    existing.assetCount += 1;
    if (asset.status === "ACTIVE") existing.activeCount += 1;
    existing.totalPurchaseCost += Number(asset.purchaseCost || 0);
    existing.totalAccumulatedDep += Number(asset.accumulatedDepreciation || 0);
    existing.totalNetBookValue += Number(asset.currentBookValue || 0);
    grouped.set(key, existing);
  }

  return Array.from(grouped.values())
    .filter((g) => g.assetCount > 0 || categories.length > 0)
    .map((g) => ({ ...g, id: g.categoryName }));
}

const REPORT_CONFIGS: Record<
  string,
  {
    defaultName: string;
    defaultIcon: React.ComponentType<{ size?: number; className?: string }>;
    fetcher: (startDate?: string, endDate?: string) => Promise<ReportRow[]>;
  }
> = {
  register: {
    defaultName: "Asset Register",
    defaultIcon: Box,
    fetcher: fetchAssetRegisterReport,
  },
  depreciation: {
    defaultName: "Depreciation Schedule",
    defaultIcon: TrendingDown,
    fetcher: fetchDepreciationScheduleReport,
  },
  transfers: {
    defaultName: "Asset Transfers",
    defaultIcon: ArrowRightLeft,
    fetcher: fetchAssetTransfersReport,
  },
  disposals: {
    defaultName: "Asset Disposals",
    defaultIcon: Trash2,
    fetcher: fetchAssetDisposalsReport,
  },
  category: {
    defaultName: "Valuation by Category",
    defaultIcon: PieChart,
    fetcher: fetchCategoryValuationReport,
  },
};

const DEFAULT_REPORT_TABS: ReportTab[] = Object.entries(REPORT_CONFIGS).map(
  ([id, cfg]) => ({
    id,
    name: cfg.defaultName,
    icon: cfg.defaultIcon,
    fetcher: cfg.fetcher,
  }),
);

export default function AssetManagementReportsPage() {
  const [reportTabs, setReportTabs] = useState<ReportTab[]>(DEFAULT_REPORT_TABS);
  const [activeTab, setActiveTab] = useState<string>(DEFAULT_REPORT_TABS[0].id);
  const [data, setData] = useState<ReportRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [columns, setColumns] = useState<Column<ReportRow>[]>([]);
  const [tableSearch, setTableSearch] = useState("");

  const [isReportDropdownOpen, setIsReportDropdownOpen] = useState(false);
  const [reportSearchQuery, setReportSearchQuery] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);

  const [filters, setFilters] = useState<ReportFilter>({});
  const [appliedFilters, setAppliedFilters] = useState<ReportFilter>({});
  const [reloadKey, setReloadKey] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 20;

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
    fetchMenusAction("asset-management")
      .then((menus: { path?: string; name?: string; icon?: string; isReportMenu?: boolean }[]) => {
        const reportMenus = Array.isArray(menus)
          ? menus.filter((m) => m.isReportMenu)
          : [];
        if (reportMenus.length > 0) {
          const iconLookup = Icons as unknown as Record<
            string,
            React.ComponentType<{ size?: number; className?: string }>
          >;
          const tabs: ReportTab[] = reportMenus
            .map((m) => {
              const id = (m.path || "").split("/").pop() || "";
              const cfg = REPORT_CONFIGS[id];
              if (!cfg) return null;
              const Icon = (m.icon && iconLookup[m.icon]) || cfg.defaultIcon || FileText;
              return {
                id,
                name: m.name || cfg.defaultName,
                icon: Icon,
                fetcher: cfg.fetcher,
              };
            })
            .filter((t): t is ReportTab => Boolean(t));

          if (tabs.length > 0) {
            setReportTabs(tabs);
            setActiveTab(tabs[0].id);
          }
        }
      })
      .catch(() => {
        // Keep DEFAULT_REPORT_TABS fallback
      });
  }, []);

  useEffect(() => {
    if (!activeTab) return;
    let cancelled = false;

    async function loadReport() {
      setLoading(true);
      setCurrentPage(1);
      try {
        const activeReport =
          reportTabs.find((t) => t.id === activeTab) || DEFAULT_REPORT_TABS[0];
        if (!activeReport) return;

        const result = await activeReport.fetcher(
          appliedFilters.startDate,
          appliedFilters.endDate,
        );
        if (cancelled) return;

        if (result && result.length > 0) {
          const firstRow = result[0];
          const dynamicColumns: Column<ReportRow>[] = Object.keys(firstRow).filter((key) => key !== "id").map((key) => ({
            header: key
              .replace(/([A-Z])/g, " $1")
              .trim()
              .replace(/^./, (str) => str.toUpperCase()),
            key,
            render: (row: ReportRow) => {
              const val = row[key];
              if (
                typeof val === "number" &&
                !key.toLowerCase().includes("date") &&
                !key.toLowerCase().includes("count")
              ) {
                return (
                  <span className="font-medium text-slate-800">
                    ৳
                    {val.toLocaleString("en-BD", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </span>
                );
              }
              if (typeof val === "number") {
                return <span className="font-semibold text-slate-800">{val}</span>;
              }
              return <span className="text-slate-700">{val ?? "—"}</span>;
            },
          }));
          setColumns(dynamicColumns);
        } else {
          setColumns([]);
        }

        setData(result || []);
      } catch (error) {
        console.error("Failed to generate asset report:", error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadReport();
    return () => {
      cancelled = true;
    };
  }, [activeTab, appliedFilters.endDate, appliedFilters.startDate, reloadKey, reportTabs]);

  const handleGenerate = useCallback(() => {
    setAppliedFilters({ ...filters });
    setReloadKey((k) => k + 1);
  }, [filters]);

  const handleFilterChange = (key: keyof ReportFilter, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value || undefined }));
  };

  const filteredReportTabs = reportTabs.filter((tab) =>
    tab.name.toLowerCase().includes(reportSearchQuery.toLowerCase()),
  );

  const searchedRows = useMemo(() => {
    const q = tableSearch.trim().toLowerCase();
    if (!q) return data;
    return data.filter((row) =>
      Object.entries(row).some(([key, v]) => key !== "id" &&
        String(v ?? "")
          .toLowerCase()
          .includes(q),
      ),
    );
  }, [data, tableSearch]);

  const activeReportObj =
    reportTabs.find((t) => t.id === activeTab) || reportTabs[0];
  const ActiveIcon = activeReportObj?.icon || FileText;

  const paginatedData = searchedRows.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage,
  );
  const totalPages = Math.max(1, Math.ceil(searchedRows.length / itemsPerPage));

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mx-auto max-w-7xl">
        {/* Header with Searchable Report Selector Parallel to Title */}
        <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">
              Fixed Asset Reports
            </h1>
            <p className="text-xs font-medium text-slate-500">
              Analyze asset register valuations, depreciation schedules, transfers, and disposals.
            </p>
          </div>

          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setIsReportDropdownOpen(!isReportDropdownOpen)}
              className="flex min-w-[240px] items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-slate-50 transition-all hover:bg-slate-800"
            >
              <div className="flex items-center gap-2">
                <ActiveIcon size={18} className="text-slate-200" />
                <span>{activeReportObj?.name}</span>
              </div>
              <ChevronDown
                size={16}
                className={`text-slate-200 transition-transform ${
                  isReportDropdownOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {isReportDropdownOpen && (
              <div className="absolute right-0 z-50 mt-2 w-72 rounded-2xl border border-slate-100 bg-white p-2 shadow-xl">
                <div className="relative mb-2 px-2 pt-2">
                  <Search
                    size={14}
                    className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type="text"
                    placeholder="Search reports..."
                    value={reportSearchQuery}
                    onChange={(e) => setReportSearchQuery(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-800 outline-none focus:border-slate-400"
                    autoFocus
                  />
                </div>
                <div className="flex max-h-64 flex-col gap-1 overflow-y-auto">
                  {filteredReportTabs.length === 0 ? (
                    <div className="py-4 text-center text-xs text-slate-400">
                      No reports found
                    </div>
                  ) : (
                    filteredReportTabs.map((tab) => {
                      const Icon = tab.icon;
                      const isSelected = activeTab === tab.id;
                      return (
                        <button
                          type="button"
                          key={tab.id}
                          onClick={() => {
                            setActiveTab(tab.id);
                            setIsReportDropdownOpen(false);
                            setReportSearchQuery("");
                          }}
                          className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold transition-all ${
                            isSelected
                              ? "bg-slate-900 text-white"
                              : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                          }`}
                        >
                          <Icon
                            size={14}
                            className={isSelected ? "text-white" : "text-slate-400"}
                          />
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

        {/* Filters */}
        <div className="mb-6 flex flex-wrap items-end gap-4 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
          <div className="min-w-[150px] flex-1">
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
              Start Date
            </label>
            <input
              type="date"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-2.5 text-sm outline-none focus:border-slate-400"
              onChange={(e) => handleFilterChange("startDate", e.target.value)}
              value={filters.startDate || ""}
            />
          </div>
          <div className="min-w-[150px] flex-1">
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
              End Date
            </label>
            <input
              type="date"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-2.5 text-sm outline-none focus:border-slate-400"
              onChange={(e) => handleFilterChange("endDate", e.target.value)}
              value={filters.endDate || ""}
            />
          </div>

          <button
            type="button"
            onClick={handleGenerate}
            className="mb-1 cursor-pointer rounded-lg bg-slate-900 px-5 py-2 text-sm font-semibold uppercase text-white shadow-sm transition-all hover:bg-blue-700"
          >
            Generate
          </button>
        </div>

        <ListToolbar
          searchValue={tableSearch}
          onSearchChange={(val) => {
            setTableSearch(val);
            setCurrentPage(1);
          }}
          searchPlaceholder={`Filter ${activeReportObj?.name || "report"} rows...`}
          records={searchedRows}
        />

        <div className="flex gap-6">
          <div className="min-w-0 flex-1">
            <div className="mb-5 flex items-center justify-between border-b border-slate-100 bg-white py-3">
              <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight text-slate-900">
                {activeReportObj?.name}
                <span className="rounded-full bg-slate-900 px-2 py-1 text-xs font-bold text-slate-200">
                  {searchedRows.length} records
                </span>
              </h2>
            </div>

            {loading ? (
              <div className="flex h-64 items-center justify-center text-sm font-medium text-slate-400">
                <div className="flex animate-pulse items-center gap-2">
                  <div className="h-4 w-4 animate-spin rounded-2xl border border-slate-100 bg-white shadow-sm" />
                  Generating report...
                </div>
              </div>
            ) : searchedRows.length === 0 ? (
              <div className="flex h-64 flex-col items-center justify-center rounded-2xl border border-slate-100 bg-white text-slate-400 shadow-sm">
                <BarChart2 size={48} className="mb-4 text-slate-200" strokeWidth={1} />
                <p className="text-sm font-medium text-slate-500">
                  No data found for the selected criteria.
                </p>
              </div>
            ) : (
              <DataTable
                columns={columns}
                data={paginatedData}
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
                totalItems={searchedRows.length}
                itemsPerPage={itemsPerPage}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
