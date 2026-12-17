"use client";

import { useMemo, type ReactNode } from "react";
import { Filter, Search, X } from "lucide-react";

export type ListFilterValues = Record<string, string>;
export type ListFilterOption = { value: string; label: string };

type ListToolbarProps<T> = {
  searchValue: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
  /** Right-aligned actions, e.g. CSV download. */
  actions?: ReactNode;
  /** Additional inline filter, e.g. Purchase Order number. */
  extraFilters?: ReactNode;
} & (
  | {
      records?: T[];
      filterLabels?: never;
      filterOptions?: never;
      filterValues?: never;
      onFilterChange?: never;
    }
  | {
      records: T[];
      filterLabels?: string[];
      /** Optional real API options; other filters still use record-derived options. */
      filterOptions?: Record<string, ListFilterOption[]>;
      filterValues: ListFilterValues;
      onFilterChange: (values: ListFilterValues) => void;
    }
);

const filterKeyCandidates: Record<string, string[]> = {
  Status: ["status", "active"],
  Category: ["category", "categoryName"],
  Type: ["type", "productType", "partnerType", "warehouseType"],
  "Partner Type": ["partnerType", "role"],
  Parent: ["parent", "parentName"],
  Branch: ["branch", "branchName"],
  Company: ["company", "companyName"],
  Country: ["country"],
  Vendor: ["vendor", "vendorName"],
  Customer: ["customer", "customerName"],
  Warehouse: ["warehouse", "warehouseName", "sourceWarehouse", "destinationWarehouse"],
  Product: ["product", "productName", "sku"],
  Permission: ["permission", "permissions"],
  Role: ["role", "roles"],
  Module: ["module", "moduleName", "name"],
  Action: ["action"],
  Manager: ["manager", "managerName"],
  Grade: ["grade"],
  Department: ["department", "departmentName"],
  Date: ["date", "holidayDate", "attendanceDate", "transactionDate", "createdAt"],
  "Date Range": ["date", "createdAt", "loginTime", "timestamp"],
  Location: ["location", "locationName"],
  Shift: ["shift", "shiftName"],
  Exception: ["exception", "exceptionType", "hasException"],
  Rate: ["rate", "taxRate"],
  Reference: ["reference", "referenceType", "referenceNo"],
  "Fiscal Year": ["fiscalYear", "fiscalYearName", "fiscalYearId"],
  Period: ["period", "periodName", "fiscalPeriod", "fiscalPeriodName", "totalPeriods"],
  "Duty Date": ["dutyDate", "date"],
  Method: ["method", "calculationMethod", "paymentMethod"],
  "Weekend Day": ["weekendDay", "dayOfWeek"],
  Entity: ["entity", "entityName", "entityType"],
  "Report Type": ["reportType"],
  Calculation: ["calculationType", "calculationMethod"],
};

function labelToFallbackKey(label: string) {
  const words = label
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (!words.length) return "";

  return words
    .map((word, index) => {
      const lower = word.toLowerCase();
      return index === 0
        ? lower
        : lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join("");
}

function normalizeFilterValue(value: unknown): string {
  if (value === null || value === undefined || value === "") {
    return "";
  }

  if (typeof value === "boolean") {
    return value ? "ACTIVE" : "INACTIVE";
  }

  if (Array.isArray(value)) {
    return value.map(normalizeFilterValue).filter(Boolean).join(", ");
  }

  if (typeof value === "object") {
    const record = value as Record<string, unknown>;
    return normalizeFilterValue(
      record.name ??
      record.label ??
      record.code ??
      record.username ??
      record.id,
    );
  }

  return String(value).trim();
}

export function getRecordFilterValue(
  record: unknown,
  label: string,
): string {
  if (!record || typeof record !== "object") {
    return "";
  }

  const source = record as Record<string, unknown>;

  if (label === "Range") {
    const fromAmount = normalizeFilterValue(source.fromAmount);
    const toAmount = normalizeFilterValue(source.toAmount);

    if (fromAmount || toAmount) {
      return `${fromAmount || "0"} - ${toAmount || "∞"}`;
    }
  }

  const candidates = [
    ...(filterKeyCandidates[label] || []),
    labelToFallbackKey(label),
  ].filter(Boolean);

  for (const key of candidates) {
    if (Object.prototype.hasOwnProperty.call(source, key)) {
      const value = normalizeFilterValue(source[key]);
      if (value) return value;
    }
  }

  return "";
}

export function applyListFilters<T>(
  records: T[],
  values: ListFilterValues,
) {
  const activeFilters = Object.entries(values).filter(
    ([, value]) => Boolean(value),
  );

  if (!activeFilters.length) {
    return records;
  }

  return records.filter((record) =>
    activeFilters.every(([label, expected]) => {
      const actual = getRecordFilterValue(record, label);
      return actual.toLowerCase() === expected.toLowerCase();
    }),
  );
}

function buildFilterOptions<T>(records: T[], label: string) {
  const values = new Set<string>();

  records.forEach((record) => {
    const value = getRecordFilterValue(record, label);
    if (value) values.add(value);
  });

  return Array.from(values).sort((a, b) => a.localeCompare(b));
}

export default function ListToolbar<T>({
  searchValue,
  onSearchChange,
  searchPlaceholder = "Search...",
  actions,
  extraFilters,
  records = [],
  filterLabels = [],
  filterOptions = {},
  filterValues = {},
  onFilterChange,
}: ListToolbarProps<T>) {
  const optionMap = useMemo(() => {
    return Object.fromEntries(
      filterLabels.map((label) => [
        label,
        buildFilterOptions(records, label),
      ]),
    ) as Record<string, string[]>;
  }, [filterLabels, records]);

  const hasActiveFilters = Object.values(filterValues).some(Boolean);
  const inlineLayout = Boolean(actions || extraFilters);

  const updateFilter = (label: string, value: string) => {
    onFilterChange?.({
      ...filterValues,
      [label]: value,
    });
  };

  const clearFilters = () => {
    onFilterChange?.({});
  };

  return (
    <div className={inlineLayout
      ? "mb-6 flex w-full flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50/60 p-3 shadow-sm xl:flex-nowrap"
      : "mb-8 flex flex-col gap-3 lg:flex-row lg:items-center"
    }>
      <div className={inlineLayout
        ? "relative min-w-[180px] flex-[1_1_240px] xl:min-w-[160px]"
        : "relative w-full max-w-lg lg:flex-none"
      }>
        <Search
          className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
          size={18}
        />
        <input
          type="text"
          value={searchValue}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder={searchPlaceholder}
          className={`w-full rounded-xl border border-slate-200 bg-white pl-12 pr-4 text-sm shadow-sm outline-none transition-all focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 ${inlineLayout ? "h-10" : "py-2.5"}`}
        />
      </div>

      {onFilterChange && filterLabels.length > 0 && (
        <div className={inlineLayout ? "flex shrink-0 flex-wrap items-center gap-2" : "flex flex-wrap items-center gap-2"}>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500">
            <Filter size={17} />
          </div>

          {filterLabels.map((label) => (
            <select
              key={label}
              value={filterValues[label] || ""}
              onChange={(event) => updateFilter(label, event.target.value)}
              className={inlineLayout
                ? "h-10 w-[132px] shrink-0 truncate rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 outline-none transition-all hover:border-slate-300 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 2xl:w-[150px]"
                : "h-10 min-w-[138px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 outline-none transition-all hover:border-slate-300 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5"
              }
              aria-label={`Filter by ${label}`}
            >
              <option value="">All {label === "Module" ? "Modules" : label}</option>
              {(filterOptions[label] ?? (optionMap[label] || []).map((value) => ({ value, label: value }))).map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          ))}

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-500 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600"
            >
              <X size={14} />
              Clear
            </button>
          )}
        </div>
      )}

      {extraFilters && (
        <div className="min-w-0 shrink-0">{extraFilters}</div>
      )}
      {actions && (
        <div className="ml-auto flex shrink-0 items-center justify-end">{actions}</div>
      )}
    </div>
  );
}
