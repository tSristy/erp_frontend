"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Calendar, Check, ChevronDown, Search } from "lucide-react";
import ListToolbar from "@/components/ui/ListToolbar";
import { DataTable, type Column } from "@/components/ui/DataTable";
import type { RetailTransactionRecord } from "@/types/retail-pos/retail-transaction";
import {
  fetchRetailSalesDependencies,
  fetchRetailTransactions,
} from "@/services/retail-pos/retail-transaction-service";
import { fetchMenusAction } from "@/app/actions";
import { api } from "@/utils/api.service";

type RetailReportTab =
  | "sales"
  | "products"
  | "payments"
  | "customers"
  | "warehouses"
  | "returns";

type RetailReportRow = {
  id: string | number;
} & Record<string, string | number | null | undefined>;

interface RawRetailDetail {
  id?: number;
  productId?: number;
  productName?: string;
  productSku?: string;
  product?: { id?: number; name?: string; sku?: string; code?: string };
  variantId?: number;
  variantSku?: string;
  variant?: { id?: number; sku?: string; name?: string };
  quantity?: number;
  qty?: number;
  unitPrice?: number;
  discount?: number;
  discountAmount?: number;
  lineTotal?: number;
}

interface RawRetailPayment {
  id?: number;
  paymentMode?: string;
  amount?: number;
  referenceNumber?: string;
  reference?: string;
}

interface RawRetailTransaction {
  id?: number;
  transactionNo?: string;
  transactionDate?: string;
  transactionType?: string;
  type?: string;
  status?: string;
  customerId?: number;
  customerName?: string;
  walkInCustomerName?: string;
  walkInCustomerPhone?: string;
  warehouseId?: number;
  warehouseName?: string;
  totalAmount?: number;
  grandTotal?: number;
  discountAmount?: number;
  discountTotal?: number;
  amountPaid?: number;
  paidAmount?: number;
  amountDue?: number;
  dueAmount?: number;
  details?: RawRetailDetail[];
  payments?: RawRetailPayment[];
}

const reportOptions: Array<{
  id: RetailReportTab;
  label: string;
  title: string;
}> = [
  {
    id: "sales",
    label: "POS Sales Register",
    title: "POS Sales Register Report",
  },
  {
    id: "products",
    label: "Product & SKU Sales Summary",
    title: "Product & SKU Sales Summary Report",
  },
  {
    id: "payments",
    label: "Payment Tender Summary",
    title: "Payment Tender Summary Report",
  },
  {
    id: "customers",
    label: "Customer & Walk-in Analysis",
    title: "Customer & Walk-in Analysis Report",
  },
  {
    id: "warehouses",
    label: "Outlet / Warehouse Sales Summary",
    title: "Outlet / Warehouse Sales Summary Report",
  },
  {
    id: "returns",
    label: "Return & Refund Register",
    title: "POS Return & Refund Report",
  },
];

function isCurrencyKey(key: string) {
  return /(amount|price|revenue|sales|total|paid|due|spent|discount|refund|net|gross)/i.test(
    key,
  );
}

function isCountKey(key: string) {
  return /(count|qty|quantity|transactions)/i.test(key);
}

function isDateKey(key: string) {
  return /(date)/i.test(key);
}

function formatCellValue(key: string, value: unknown): React.ReactNode {
  if (value === null || value === undefined || value === "") {
    return "—";
  }

  if (typeof value === "boolean") {
    return value ? "Yes" : "No";
  }

  if (typeof value === "number") {
    if (isCurrencyKey(key) && !isCountKey(key)) {
      return `৳${value.toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`;
    }

    return value.toLocaleString();
  }

  if (typeof value === "string") {
    const numeric = Number(value);
    if (
      value.trim() !== "" &&
      !Number.isNaN(numeric) &&
      isCurrencyKey(key) &&
      !isCountKey(key)
    ) {
      return `৳${numeric.toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`;
    }

    if (isDateKey(key) && value.includes("T")) {
      return value.split("T")[0];
    }

    return value.replaceAll("_", " ");
  }

  return String(value);
}

export default function RetailPosReportsPage() {
  const [availableReports, setAvailableReports] = useState(reportOptions);
  const [activeTab, setActiveTab] = useState<RetailReportTab>("sales");
  const [startDate, setStartDate] = useState("2025-01-01");
  const [endDate, setEndDate] = useState("2026-12-31");
  const [appliedDates, setAppliedDates] = useState({
    startDate: "2025-01-01",
    endDate: "2026-12-31",
  });
  const [loading, setLoading] = useState(true);
  const [transactions, setTransactions] = useState<RetailTransactionRecord[]>([]);
  const [rawTransactions, setRawTransactions] = useState<RawRetailTransaction[]>([]);
  const [productNameMap, setProductNameMap] = useState<Map<string, { label: string; sku?: string }>>(
    new Map(),
  );
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const [isSelectOpen, setIsSelectOpen] = useState(false);
  const [reportSearch, setReportSearch] = useState("");
  const selectRef = useRef<HTMLDivElement>(null);

  const itemsPerPage = 10;

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (selectRef.current && !selectRef.current.contains(event.target as Node)) {
        setIsSelectOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchMenusAction("retail-pos")
      .then((menus: { path?: string; name?: string; isReportMenu?: boolean }[]) => {
        if (cancelled || !Array.isArray(menus)) return;
        const reportMenus = menus.filter((m) => m.isReportMenu);
        if (reportMenus.length > 0) {
          const matched = reportMenus
            .map((m) => {
              const id = (m.path || "").split("/").pop() as RetailReportTab;
              const def = reportOptions.find((o) => o.id === id);
              if (!def) return null;
              return {
                ...def,
                label: m.name || def.label,
              };
            })
            .filter((item): item is (typeof reportOptions)[number] => Boolean(item));
          if (matched.length > 0) {
            setAvailableReports(matched);
            setActiveTab(matched[0].id);
          }
        }
      })
      .catch(() => {
        // Keep default reportOptions
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const fetchRetailReportData = useCallback(async () => {
    const [enrichedResponse, rawResponse, dependencies] = await Promise.all([
      fetchRetailTransactions({ page: 1, limit: 500 }).catch(() => ({
        data: [] as RetailTransactionRecord[],
        total: 0,
      })),
      api
        .get("/api/v1/pos/retail/transactions", { params: { page: 0, size: 500 } })
        .catch(() => ({ success: false, data: [] })),
      fetchRetailSalesDependencies().catch(() => ({
        products: [],
        customers: [],
        warehouses: [],
      })),
    ]);

    const prodMap = new Map<string, { label: string; sku?: string }>();
    (dependencies.products || []).forEach((p) => {
      prodMap.set(String(p.value), { label: p.label, sku: p.sku });
    });

    let rawList: RawRetailTransaction[] = [];
    if (rawResponse.success && rawResponse.data) {
      const payload = rawResponse.data as
        | { content?: RawRetailTransaction[]; data?: RawRetailTransaction[] }
        | RawRetailTransaction[];
      rawList = Array.isArray(payload)
        ? payload
        : payload?.content || payload?.data || [];
    }

    return {
      enriched: enrichedResponse.data || [],
      rawList,
      prodMap,
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchRetailReportData()
      .then((result) => {
        if (!cancelled) {
          setTransactions(result.enriched);
          setRawTransactions(result.rawList);
          setProductNameMap(result.prodMap);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [fetchRetailReportData]);

  const inDateRange = useCallback(
    (dateValue?: string) => {
      if (!dateValue) return true;
      const normalized = dateValue.slice(0, 10);
      return (
        normalized >= appliedDates.startDate &&
        normalized <= appliedDates.endDate
      );
    },
    [appliedDates.endDate, appliedDates.startDate],
  );

  const dateFilteredTransactions = useMemo(
    () => transactions.filter((tx) => inDateRange(tx.transactionDate)),
    [transactions, inDateRange],
  );

  const dateFilteredRaw = useMemo(
    () => rawTransactions.filter((tx) => inDateRange(tx.transactionDate)),
    [rawTransactions, inDateRange],
  );

  const saleNoById = useMemo(() => {
    const map = new Map<string, string>();
    transactions.forEach((tx) => {
      if (tx.id && tx.transactionNo) {
        map.set(String(tx.id), tx.transactionNo);
      }
    });
    return map;
  }, [transactions]);

  const rows = useMemo<RetailReportRow[]>(() => {
    if (activeTab === "sales") {
      return dateFilteredTransactions
        .filter((tx) => !tx.transactionType || tx.transactionType === "SALES")
        .map((tx, idx) => ({
          id: tx.id ?? idx + 1,
          transactionNo: tx.transactionNo || `POS-${idx + 1}`,
          transactionDate: tx.transactionDate || "—",
          customerName: tx.customerName || "Walk-in Customer",
          warehouseName: tx.warehouseName || "—",
          status: tx.status || "COMPLETED",
          discountAmount: Number(tx.discountAmount || 0),
          totalAmount: Number(tx.totalAmount || 0),
          paidAmount: Number(tx.paidAmount || 0),
          dueAmount: Number(tx.dueAmount || 0),
        }));
    }

    if (activeTab === "products") {
      const productMap = new Map<
        string,
        {
          productName: string;
          sku: string;
          transactionsCount: number;
          quantitySold: number;
          discountGiven: number;
          totalRevenue: number;
        }
      >();

      dateFilteredRaw
        .filter((tx) => {
          const type = tx.transactionType || tx.type || "SALES";
          return type === "SALES" && tx.status !== "VOIDED";
        })
        .forEach((tx) => {
          const seenInTx = new Set<string>();
          (tx.details || []).forEach((line) => {
            const prodId = String(line.productId || line.product?.id || "");
            const lookup = prodId ? productNameMap.get(prodId) : undefined;
            const productName =
              line.productName ||
              line.product?.name ||
              lookup?.label ||
              (prodId ? `Product #${prodId}` : "POS Item");
            const sku =
              line.variantSku ||
              line.variant?.sku ||
              line.productSku ||
              line.product?.sku ||
              lookup?.sku ||
              "—";
            const key = `${productName}__${sku}`;

            const qty = Number(line.quantity ?? line.qty ?? 0);
            const discount = Number(line.discountAmount ?? line.discount ?? 0);
            const total =
              line.lineTotal !== undefined && line.lineTotal !== null
                ? Number(line.lineTotal)
                : Math.max(0, qty * Number(line.unitPrice || 0) - discount);

            const current = productMap.get(key) || {
              productName,
              sku,
              transactionsCount: 0,
              quantitySold: 0,
              discountGiven: 0,
              totalRevenue: 0,
            };

            if (!seenInTx.has(key)) {
              current.transactionsCount += 1;
              seenInTx.add(key);
            }
            current.quantitySold += qty;
            current.discountGiven += discount;
            current.totalRevenue += total;
            productMap.set(key, current);
          });
        });

      return Array.from(productMap.values())
        .sort((a, b) => b.totalRevenue - a.totalRevenue)
        .map((entry, idx) => ({
          id: idx + 1,
          productName: entry.productName,
          sku: entry.sku,
          transactionsCount: entry.transactionsCount,
          quantitySold: entry.quantitySold,
          discountGiven: entry.discountGiven,
          totalRevenue: entry.totalRevenue,
        }));
    }

    if (activeTab === "payments") {
      const paymentMap = new Map<
        string,
        {
          paymentMode: string;
          transactions: number;
          totalAmount: number;
        }
      >();

      dateFilteredRaw
        .filter((tx) => {
          const type = tx.transactionType || tx.type || "SALES";
          return type === "SALES" && tx.status !== "VOIDED";
        })
        .forEach((tx) => {
          if (Array.isArray(tx.payments) && tx.payments.length > 0) {
            tx.payments.forEach((p) => {
              const mode = p.paymentMode || "CASH";
              const current = paymentMap.get(mode) || {
                paymentMode: mode,
                transactions: 0,
                totalAmount: 0,
              };
              current.transactions += 1;
              current.totalAmount += Number(p.amount || 0);
              paymentMap.set(mode, current);
            });
          } else {
            const paid = Number(tx.amountPaid ?? tx.paidAmount ?? tx.totalAmount ?? 0);
            if (paid > 0) {
              const mode = "CASH";
              const current = paymentMap.get(mode) || {
                paymentMode: mode,
                transactions: 0,
                totalAmount: 0,
              };
              current.transactions += 1;
              current.totalAmount += paid;
              paymentMap.set(mode, current);
            }
          }
        });

      return Array.from(paymentMap.values())
        .sort((a, b) => b.totalAmount - a.totalAmount)
        .map((entry, idx) => ({
          id: idx + 1,
          paymentMode: entry.paymentMode,
          transactions: entry.transactions,
          totalAmount: entry.totalAmount,
        }));
    }

    if (activeTab === "customers") {
      const customerMap = new Map<
        string,
        {
          customerName: string;
          customerType: string;
          salesCount: number;
          totalSpent: number;
          totalPaid: number;
          totalDue: number;
        }
      >();

      dateFilteredTransactions
        .filter((tx) => !tx.transactionType || tx.transactionType === "SALES")
        .forEach((tx) => {
          const name = tx.customerName || "Walk-in Customer";
          const isWalkIn =
            !tx.customerId ||
            tx.customerId === "WALK_IN" ||
            name.toLowerCase().includes("walk-in");
          const current = customerMap.get(name) || {
            customerName: name,
            customerType: isWalkIn ? "Walk-in" : "Registered",
            salesCount: 0,
            totalSpent: 0,
            totalPaid: 0,
            totalDue: 0,
          };

          current.salesCount += 1;
          current.totalSpent += Number(tx.totalAmount || 0);
          current.totalPaid += Number(tx.paidAmount || 0);
          current.totalDue += Number(tx.dueAmount || 0);
          customerMap.set(name, current);
        });

      return Array.from(customerMap.values())
        .sort((a, b) => b.totalSpent - a.totalSpent)
        .map((entry, idx) => ({
          id: idx + 1,
          customerName: entry.customerName,
          customerType: entry.customerType,
          salesCount: entry.salesCount,
          totalSpent: entry.totalSpent,
          totalPaid: entry.totalPaid,
          totalDue: entry.totalDue,
        }));
    }

    if (activeTab === "warehouses") {
      const warehouseMap = new Map<
        string,
        {
          warehouseName: string;
          salesCount: number;
          grossSales: number;
          returnsCount: number;
          returnAmount: number;
        }
      >();

      dateFilteredTransactions.forEach((tx) => {
        const whName = tx.warehouseName || "Default Outlet";
        const current = warehouseMap.get(whName) || {
          warehouseName: whName,
          salesCount: 0,
          grossSales: 0,
          returnsCount: 0,
          returnAmount: 0,
        };

        if (tx.transactionType === "RETURN") {
          current.returnsCount += 1;
          current.returnAmount += Number(tx.totalAmount || 0);
        } else {
          current.salesCount += 1;
          current.grossSales += Number(tx.totalAmount || 0);
        }

        warehouseMap.set(whName, current);
      });

      return Array.from(warehouseMap.values())
        .sort((a, b) => b.grossSales - a.grossSales)
        .map((entry, idx) => ({
          id: idx + 1,
          warehouseName: entry.warehouseName,
          salesCount: entry.salesCount,
          grossSales: entry.grossSales,
          returnsCount: entry.returnsCount,
          returnAmount: entry.returnAmount,
          netRevenue: entry.grossSales - entry.returnAmount,
        }));
    }

    return dateFilteredTransactions
      .filter((tx) => tx.transactionType === "RETURN")
      .map((tx, idx) => ({
        id: tx.id ?? idx + 1,
        transactionNo: tx.transactionNo || `RET-${idx + 1}`,
        transactionDate: tx.transactionDate || "—",
        referenceTransactionNo:
          tx.referenceTransactionNo ||
          (tx.referenceTransactionId
            ? saleNoById.get(String(tx.referenceTransactionId)) ||
              `#${tx.referenceTransactionId}`
            : "—"),
        customerName: tx.customerName || "Walk-in Customer",
        warehouseName: tx.warehouseName || "—",
        itemCount: Number(tx.itemCount || 0),
        returnQty: Number(tx.returnQty || 0),
        createdBy: tx.createdBy || "—",
        status: tx.status || "COMPLETED",
        refundAmount: Number(tx.totalAmount || 0),
      }));
  }, [activeTab, dateFilteredRaw, dateFilteredTransactions, productNameMap, saleNoById]);

  const filteredData = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    if (!query) return rows;

    return rows.filter((row) =>
      Object.values(row).some((value) =>
        String(value ?? "")
          .toLowerCase()
          .includes(query),
      ),
    );
  }, [rows, searchTerm]);

  const returnSummary = useMemo(() => {
    if (activeTab !== "returns") return null;
    return {
      returnsCount: rows.length,
      returnedQty: rows.reduce((sum, row) => sum + Number(row.returnQty || 0), 0),
      refundAmount: rows.reduce((sum, row) => sum + Number(row.refundAmount || 0), 0),
    };
  }, [activeTab, rows]);

  const paginatedData = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredData.slice(startIndex, startIndex + itemsPerPage);
  }, [currentPage, filteredData]);

  const columns = useMemo<Column<RetailReportRow>[]>(() => {
    if (activeTab === "sales") {
      return [
        { header: "Transaction No", key: "transactionNo", render: (r) => <span className="font-semibold text-slate-900">{formatCellValue("transactionNo", r.transactionNo)}</span> },
        { header: "Date", key: "transactionDate", render: (r) => formatCellValue("transactionDate", r.transactionDate) },
        { header: "Customer", key: "customerName", render: (r) => formatCellValue("customerName", r.customerName) },
        { header: "Outlet / Warehouse", key: "warehouseName", render: (r) => formatCellValue("warehouseName", r.warehouseName) },
        { header: "Status", key: "status", render: (r) => formatCellValue("status", r.status) },
        { header: "Discount", key: "discountAmount", render: (r) => formatCellValue("discountAmount", r.discountAmount) },
        { header: "Total Amount", key: "totalAmount", render: (r) => <span className="font-semibold text-slate-900">{formatCellValue("totalAmount", r.totalAmount)}</span> },
        { header: "Paid", key: "paidAmount", render: (r) => <span className="font-semibold text-emerald-700">{formatCellValue("paidAmount", r.paidAmount)}</span> },
        { header: "Due", key: "dueAmount", render: (r) => <span className="font-semibold text-amber-700">{formatCellValue("dueAmount", r.dueAmount)}</span> },
      ];
    }

    if (activeTab === "products") {
      return [
        { header: "Product Name", key: "productName", render: (r) => <span className="font-semibold text-slate-900">{formatCellValue("productName", r.productName)}</span> },
        { header: "Variant / SKU", key: "sku", render: (r) => formatCellValue("sku", r.sku) },
        { header: "Transactions", key: "transactionsCount", render: (r) => formatCellValue("transactionsCount", r.transactionsCount) },
        { header: "Quantity Sold", key: "quantitySold", render: (r) => formatCellValue("quantitySold", r.quantitySold) },
        { header: "Discount Given", key: "discountGiven", render: (r) => formatCellValue("discountGiven", r.discountGiven) },
        { header: "Total Revenue", key: "totalRevenue", render: (r) => <span className="font-semibold text-slate-900">{formatCellValue("totalRevenue", r.totalRevenue)}</span> },
      ];
    }

    if (activeTab === "payments") {
      return [
        { header: "Payment Mode", key: "paymentMode", render: (r) => <span className="font-semibold text-slate-900">{formatCellValue("paymentMode", r.paymentMode)}</span> },
        { header: "Transactions", key: "transactions", render: (r) => formatCellValue("transactions", r.transactions) },
        { header: "Total Amount", key: "totalAmount", render: (r) => <span className="font-semibold text-emerald-700">{formatCellValue("totalAmount", r.totalAmount)}</span> },
      ];
    }

    if (activeTab === "customers") {
      return [
        { header: "Customer Name", key: "customerName", render: (r) => <span className="font-semibold text-slate-900">{formatCellValue("customerName", r.customerName)}</span> },
        { header: "Customer Type", key: "customerType", render: (r) => formatCellValue("customerType", r.customerType) },
        { header: "Sales Count", key: "salesCount", render: (r) => formatCellValue("salesCount", r.salesCount) },
        { header: "Total Spent", key: "totalSpent", render: (r) => <span className="font-semibold text-slate-900">{formatCellValue("totalSpent", r.totalSpent)}</span> },
        { header: "Total Paid", key: "totalPaid", render: (r) => <span className="font-semibold text-emerald-700">{formatCellValue("totalPaid", r.totalPaid)}</span> },
        { header: "Total Due", key: "totalDue", render: (r) => <span className="font-semibold text-amber-700">{formatCellValue("totalDue", r.totalDue)}</span> },
      ];
    }

    if (activeTab === "warehouses") {
      return [
        { header: "Outlet / Warehouse", key: "warehouseName", render: (r) => <span className="font-semibold text-slate-900">{formatCellValue("warehouseName", r.warehouseName)}</span> },
        { header: "Sales Count", key: "salesCount", render: (r) => formatCellValue("salesCount", r.salesCount) },
        { header: "Gross Sales", key: "grossSales", render: (r) => formatCellValue("grossSales", r.grossSales) },
        { header: "Returns Count", key: "returnsCount", render: (r) => formatCellValue("returnsCount", r.returnsCount) },
        { header: "Return Amount", key: "returnAmount", render: (r) => <span className="text-rose-700">{formatCellValue("returnAmount", r.returnAmount)}</span> },
        { header: "Net Revenue", key: "netRevenue", render: (r) => <span className="font-semibold text-emerald-700">{formatCellValue("netRevenue", r.netRevenue)}</span> },
      ];
    }

    return [
      { header: "Return No", key: "transactionNo", render: (r) => <span className="font-semibold text-slate-900">{formatCellValue("transactionNo", r.transactionNo)}</span> },
      { header: "Date", key: "transactionDate", render: (r) => formatCellValue("transactionDate", r.transactionDate) },
      { header: "Original Sale Ref", key: "referenceTransactionNo", render: (r) => formatCellValue("referenceTransactionNo", r.referenceTransactionNo) },
      { header: "Customer", key: "customerName", render: (r) => formatCellValue("customerName", r.customerName) },
      { header: "Outlet / Warehouse", key: "warehouseName", render: (r) => formatCellValue("warehouseName", r.warehouseName) },
      { header: "Items", key: "itemCount", render: (r) => formatCellValue("itemCount", r.itemCount) },
      { header: "Return Qty", key: "returnQty", render: (r) => <span className="font-semibold text-slate-900">{formatCellValue("returnQty", r.returnQty)}</span> },
      { header: "Created By", key: "createdBy", render: (r) => formatCellValue("createdBy", r.createdBy) },
      { header: "Status", key: "status", render: (r) => formatCellValue("status", r.status) },
      { header: "Refund Amount", key: "refundAmount", render: (r) => <span className="font-semibold text-rose-700">{formatCellValue("refundAmount", r.refundAmount)}</span> },
    ];
  }, [activeTab]);

  const activeReport =
    availableReports.find((option) => option.id === activeTab) ||
    availableReports[0] ||
    reportOptions[0];

  const filteredReports = availableReports.filter((option) =>
    option.label.toLowerCase().includes(reportSearch.toLowerCase()),
  );

  const handleGenerate = async () => {
    setAppliedDates({ startDate, endDate });
    setCurrentPage(1);
    setLoading(true);
    try {
      const result = await fetchRetailReportData();
      setTransactions(result.enriched);
      setRawTransactions(result.rawList);
      setProductNameMap(result.prodMap);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">
              Retail POS Reports
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              Review counter sales registers, SKU performance, payment tender breakdowns, outlet revenue, and return refunds.
            </p>
          </div>

          <div className="relative w-full md:w-80" ref={selectRef}>
            <label className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Select Report Type
            </label>
            <button
              type="button"
              onClick={() => setIsSelectOpen(!isSelectOpen)}
              className="flex w-full items-center justify-between rounded-xl border border-slate-800 bg-slate-900 px-4 py-2.5 text-left text-sm font-medium text-white shadow-sm transition-all hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:ring-offset-1"
            >
              <span className="truncate">{activeReport.label}</span>
              <ChevronDown
                className={`h-4 w-4 text-slate-400 transition-transform duration-200 ${
                  isSelectOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {isSelectOpen && (
              <div className="absolute right-0 z-50 mt-2 w-full origin-top-right rounded-xl border border-slate-800 bg-slate-900 p-1.5 shadow-xl ring-1 ring-black ring-opacity-5 focus:outline-none">
                <div className="relative mb-1.5">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search reports..."
                    value={reportSearch}
                    onChange={(event) => setReportSearch(event.target.value)}
                    className="w-full rounded-lg bg-slate-800 py-2 pl-9 pr-3 text-xs text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-600"
                    onClick={(event) => event.stopPropagation()}
                  />
                </div>
                <div className="max-h-60 overflow-y-auto space-y-0.5">
                  {filteredReports.length === 0 ? (
                    <div className="py-3 text-center text-xs text-slate-500">
                      No matching reports
                    </div>
                  ) : (
                    filteredReports.map((option) => (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => {
                          setActiveTab(option.id);
                          setCurrentPage(1);
                          setIsSelectOpen(false);
                          setReportSearch("");
                        }}
                        className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors ${
                          activeTab === option.id
                            ? "bg-slate-800 text-white"
                            : "text-slate-300 hover:bg-slate-800/60 hover:text-white"
                        }`}
                      >
                        <span className="truncate">{option.label}</span>
                        {activeTab === option.id && (
                          <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                        )}
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex flex-wrap items-center gap-4">
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                Start Date
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(event) => setStartDate(event.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                End Date
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(event) => setEndDate(event.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
            <div className="mt-5">
              <button
                type="button"
                onClick={handleGenerate}
                className="flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800"
              >
                <Calendar size={16} /> Generate
              </button>
            </div>
          </div>
        </div>

        {activeTab === "returns" && returnSummary && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Return Transactions</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">{returnSummary.returnsCount}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Returned Quantity</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">{formatCellValue("returnQty", returnSummary.returnedQty)}</p>
            </div>
            <div className="rounded-xl border border-rose-100 bg-rose-50/60 p-4 shadow-sm">
              <p className="text-[10px] font-bold uppercase tracking-wider text-rose-500">Refund Amount</p>
              <p className="mt-1 text-2xl font-bold text-rose-700">{formatCellValue("refundAmount", returnSummary.refundAmount)}</p>
            </div>
          </div>
        )}

        <ListToolbar
          searchValue={searchTerm}
          onSearchChange={(val) => {
            setSearchTerm(val);
            setCurrentPage(1);
          }}
          searchPlaceholder="Filter current report rows..."
          records={filteredData}
        />

        {loading ? (
          <div className="py-5">
            <div className="h-1 w-full overflow-hidden bg-slate-100">
              <div className="h-full animate-linear-loading bg-blue-200" />
            </div>
          </div>
        ) : (
          <DataTable
            data={paginatedData}
            columns={columns}
            currentPage={currentPage}
            totalPages={Math.max(1, Math.ceil(filteredData.length / itemsPerPage))}
            totalItems={filteredData.length}
            itemsPerPage={itemsPerPage}
            onPageChange={setCurrentPage}
          />
        )}
      </div>
    </div>
  );
}
