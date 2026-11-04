"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  BarChart2,
  CalendarCheck2,
  ChevronDown,
  ClipboardCheck,
  FileText,
  Landmark,
  PieChart,
  Search,
} from "lucide-react";
import ListToolbar from "@/components/ui/ListToolbar";
import { DataTable, type Column } from "@/components/ui/DataTable";
import {
  calculateWarrantyDeadlines,
  fetchWarrantyClaims,
  fetchWarrantyRegistrations,
  fetchWarrantyReplacements,
} from "@/services/warranty-management/warranty-management-service";

export type ReportFilter = {
  startDate?: string;
  endDate?: string;
};

type ReportRow = { id: string | number } & Record<
  string,
  string | number | null | undefined
>;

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

async function fetchActiveBufferRegisterReport(
  startDate?: string,
  endDate?: string,
): Promise<ReportRow[]> {
  const regs = await fetchWarrantyRegistrations();
  return regs
    .filter((r) => withinDateRange(r.startDate, startDate, endDate))
    .map((r) => {
      const calc = calculateWarrantyDeadlines({
        startDate: r.startDate,
        durationMonths: r.durationMonths,
        bufferDays: r.bufferDays,
      });
      return {
        id: r.id,
        registrationNo: r.registrationNumber,
        serialNumber: r.serialNumber,
        product: r.productName,
        customer: r.customerName,
        startDate: r.startDate,
        durationMonths: r.durationMonths,
        bufferDays: r.bufferDays,
        standardExpiryDate: calc.standardExpiryDate,
        finalClaimDeadline: calc.finalClaimDeadline,
        daysToFinalDeadline: calc.daysToFinalDeadline,
        entitlementStatus: calc.eligibilityStatus,
        status: r.status,
      };
    });
}

async function fetchClaimsLifecycleReport(
  startDate?: string,
  endDate?: string,
): Promise<ReportRow[]> {
  const claims = await fetchWarrantyClaims();
  return claims
    .filter((c) => withinDateRange(c.claimDate, startDate, endDate))
    .map((c) => ({
      id: c.id,
      claimNumber: c.claimNumber,
      claimDate: c.claimDate,
      serialNumber: c.serialNumber,
      product: c.productName,
      customer: c.customerName,
      issueCategory: c.issueCategory,
      eligibility: c.eligibilityStatus,
      lifecycleStage: c.status,
      resolutionType: c.resolutionType,
      replacementSerial: c.replacementSerialNumber || "—",
    }));
}

async function fetchFinancialImpactReport(
  startDate?: string,
  endDate?: string,
): Promise<ReportRow[]> {
  const claims = await fetchWarrantyClaims();
  return claims
    .filter((c) => withinDateRange(c.claimDate, startDate, endDate))
    .map((c) => ({
      id: c.id,
      claimNumber: c.claimNumber,
      claimDate: c.claimDate,
      product: c.productName,
      resolutionType: c.resolutionType,
      accountingMethod: c.accountingMethod,
      partsOrUnitCost: Number(c.partsOrUnitCost || 0),
      laborCost: Number(c.laborCost || 0),
      customerCopayAmount: Number(c.customerCopayAmount || 0),
      salvageRecoveryAmount: Number(c.salvageRecoveryAmount || 0),
      netWarrantyExpense: Number(c.netWarrantyExpense || 0),
      debitGlAccount: c.debitAccountLabel,
      creditGlAccount: c.creditAccountLabel,
      journalVoucher: c.journalReference || "Pending Posting",
    }));
}

async function fetchAdvanceReplacementAuditReport(
  startDate?: string,
  endDate?: string,
): Promise<ReportRow[]> {
  const [claims, replacements] = await Promise.all([
    fetchWarrantyClaims(),
    fetchWarrantyReplacements(),
  ]);
  const rmaRows = replacements
    .filter(
      (r) =>
        (r.isAdvanceReplacement || r.defectiveReturnStatus === "PENDING_RETURN") &&
        withinDateRange(r.transactionDate, startDate, endDate),
    )
    .map((r) => ({
      id: r.id,
      rmaNumber: r.rmaNumber,
      claimNumber: r.claimNumber,
      customer: r.customerName,
      product: r.productName,
      defectiveSerial: r.originalSerialNumber,
      dispatchedReplacementSerial: r.replacementSerialNumber || "—",
      dispatchDate: r.transactionDate,
      defectiveReturnDueDate: r.defectiveReturnDueDate || "—",
      defectiveReturnStatus: r.defectiveReturnStatus,
      quarantineDisposition: r.dispositionAction,
      exposureAmount: Number(r.replacementUnitCost || 0),
    }));

  if (rmaRows.length > 0) return rmaRows;

  return claims
    .filter(
      (c) =>
        c.isAdvanceReplacement &&
        withinDateRange(c.claimDate, startDate, endDate),
    )
    .map((c) => ({
      id: c.id,
      rmaNumber: `RMA-${c.id}`,
      claimNumber: c.claimNumber,
      customer: c.customerName,
      product: c.productName,
      defectiveSerial: c.serialNumber,
      dispatchedReplacementSerial: c.replacementSerialNumber || "—",
      dispatchDate: c.claimDate,
      defectiveReturnDueDate: c.defectiveReturnDueDate || "—",
      defectiveReturnStatus: c.defectiveReturnStatus,
      quarantineDisposition: "PENDING_IN_QUARANTINE",
      exposureAmount: Number(c.partsOrUnitCost || 0),
    }));
}

async function fetchProductDefectAnalysisReport(
  startDate?: string,
  endDate?: string,
): Promise<ReportRow[]> {
  const claims = await fetchWarrantyClaims();
  const filtered = claims.filter((c) =>
    withinDateRange(c.claimDate, startDate, endDate),
  );
  const grouped = new Map<
    string,
    {
      productName: string;
      totalClaimsCount: number;
      bufferPeriodCount: number;
      advanceReplacedCount: number;
      totalPartsAndLaborCost: number;
      totalSalvageRecovered: number;
      totalNetExpense: number;
    }
  >();

  for (const c of filtered) {
    const key = c.productName || "Unspecified Product";
    const row = grouped.get(key) || {
      productName: key,
      totalClaimsCount: 0,
      bufferPeriodCount: 0,
      advanceReplacedCount: 0,
      totalPartsAndLaborCost: 0,
      totalSalvageRecovered: 0,
      totalNetExpense: 0,
    };
    row.totalClaimsCount += 1;
    if (c.eligibilityStatus === "WITHIN_BUFFER_PERIOD") {
      row.bufferPeriodCount += 1;
    }
    if (c.isAdvanceReplacement) {
      row.advanceReplacedCount += 1;
    }
    row.totalPartsAndLaborCost +=
      Number(c.partsOrUnitCost || 0) + Number(c.laborCost || 0);
    row.totalSalvageRecovered += Number(c.salvageRecoveryAmount || 0);
    row.totalNetExpense += Number(c.netWarrantyExpense || 0);
    grouped.set(key, row);
  }

  return Array.from(grouped.values()).map((g) => ({
    id: g.productName,
    ...g,
  }));
}

const DEFAULT_REPORT_TABS: ReportTab[] = [
  {
    id: "entitlement",
    name: "Active & Buffer Warranty Register",
    icon: CalendarCheck2,
    fetcher: fetchActiveBufferRegisterReport,
  },
  {
    id: "claims",
    name: "Claims Lifecycle & Aging",
    icon: ClipboardCheck,
    fetcher: fetchClaimsLifecycleReport,
  },
  {
    id: "financials",
    name: "Financial Impact & GL Expense",
    icon: Landmark,
    fetcher: fetchFinancialImpactReport,
  },
  {
    id: "advance",
    name: "Advance Replacement Pending Returns",
    icon: AlertTriangle,
    fetcher: fetchAdvanceReplacementAuditReport,
  },
  {
    id: "defects",
    name: "Product Failure & Cost Analysis",
    icon: PieChart,
    fetcher: fetchProductDefectAnalysisReport,
  },
];

export default function WarrantyReportsPage() {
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
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsReportDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadReport() {
      setLoading(true);
      setCurrentPage(1);
      try {
        const activeReport =
          DEFAULT_REPORT_TABS.find((t) => t.id === activeTab) ||
          DEFAULT_REPORT_TABS[0];
        const result = await activeReport.fetcher(
          appliedFilters.startDate,
          appliedFilters.endDate,
        );
        if (cancelled) return;

        if (result && result.length > 0) {
          const firstRow = result[0];
          const dynamicColumns: Column<ReportRow>[] = Object.keys(firstRow)
            .filter((key) => key !== "id")
            .map((key) => ({
              header: key
                .replace(/([A-Z])/g, " $1")
                .trim()
                .replace(/^./, (str) => str.toUpperCase()),
              key,
              render: (row: ReportRow) => {
                const val = row[key];
                const lowerKey = key.toLowerCase();
                if (
                  typeof val === "number" &&
                  (lowerKey.includes("cost") ||
                    lowerKey.includes("expense") ||
                    lowerKey.includes("amount") ||
                    lowerKey.includes("recovered"))
                ) {
                  return (
                    <span className="font-semibold text-slate-900">
                      ৳
                      {val.toLocaleString("en-BD", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </span>
                  );
                }
                if (typeof val === "number") {
                  return (
                    <span className="font-semibold text-slate-800">{val}</span>
                  );
                }
                return <span className="text-slate-700">{val ?? "—"}</span>;
              },
            }));
          setColumns(dynamicColumns);
        } else {
          setColumns([]);
        }
        setData(result || []);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void loadReport();
    return () => {
      cancelled = true;
    };
  }, [activeTab, appliedFilters.endDate, appliedFilters.startDate, reloadKey]);

  const handleGenerate = useCallback(() => {
    setAppliedFilters({ ...filters });
    setReloadKey((k) => k + 1);
  }, [filters]);

  const filteredReportTabs = DEFAULT_REPORT_TABS.filter((tab) =>
    tab.name.toLowerCase().includes(reportSearchQuery.toLowerCase()),
  );

  const searchedRows = useMemo(() => {
    const q = tableSearch.trim().toLowerCase();
    if (!q) return data;
    return data.filter((row) =>
      Object.entries(row).some(
        ([key, v]) =>
          key !== "id" && String(v ?? "").toLowerCase().includes(q),
      ),
    );
  }, [data, tableSearch]);

  const activeReportObj =
    DEFAULT_REPORT_TABS.find((t) => t.id === activeTab) ||
    DEFAULT_REPORT_TABS[0];
  const ActiveIcon = activeReportObj?.icon || FileText;

  const paginatedData = searchedRows.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage,
  );
  const totalPages = Math.max(
    1,
    Math.ceil(searchedRows.length / itemsPerPage),
  );

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mx-auto max-w-7xl">
        <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">
              Warranty & Financial Reports
            </h1>
            <p className="text-xs font-medium text-slate-500">
              Analyze Buffer Warranty Days deadlines, claim lifecycle aging,
              Advance Replacement pending returns, and GL financial impact.
            </p>
          </div>

          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setIsReportDropdownOpen(!isReportDropdownOpen)}
              className="flex min-w-[260px] items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-slate-50 transition-all hover:bg-slate-800"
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
              <div className="absolute right-0 z-50 mt-2 w-80 rounded-2xl border border-slate-100 bg-white p-2 shadow-xl">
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
                  {filteredReportTabs.map((tab) => {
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
                          className={
                            isSelected ? "text-white" : "text-slate-400"
                          }
                        />
                        {tab.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="mb-6 flex flex-wrap items-end gap-4 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
          <div className="min-w-[150px] flex-1">
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
              Start Date
            </label>
            <input
              type="date"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-2.5 text-sm outline-none focus:border-slate-400"
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  startDate: e.target.value || undefined,
                }))
              }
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
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  endDate: e.target.value || undefined,
                }))
              }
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
              Generating report...
            </div>
          ) : searchedRows.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center rounded-2xl border border-slate-100 bg-white text-slate-400 shadow-sm">
              <BarChart2
                size={48}
                className="mb-4 text-slate-200"
                strokeWidth={1}
              />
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
  );
}
