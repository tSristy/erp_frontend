"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Calendar, Check, ChevronDown, Search } from "lucide-react";
import ListToolbar from "@/components/ui/ListToolbar";
import { DataTable, type Column } from "@/components/ui/DataTable";
import type { RestaurantOrderFormData } from "@/types/restaurant-pos/restaurant";
import { getMockRestaurantOrders } from "@/services/restaurant-pos/restaurant-service";
import { fetchRestaurantSessionStatus } from "@/services/restaurant-pos/restaurant-session-service";
import type { RestaurantPosDayRecord, RestaurantPosShiftRecord } from "@/types/restaurant-pos/restaurant-session";
import { fetchMenusAction } from "@/app/actions";
import { api } from "@/utils/api.service";

type RestaurantReportTab =
  | "orders"
  | "items"
  | "tables"
  | "waiters"
  | "payments"
  | "returns"
  | "shifts"
  | "days";

type RestaurantReportRow = {
  id: string | number;
} & Record<string, string | number | null | undefined>;

const reportOptions: Array<{
  id: RestaurantReportTab;
  label: string;
  title: string;
}> = [
  {
    id: "orders",
    label: "Order & Billing Register",
    title: "Order & Billing Register Report",
  },
  {
    id: "items",
    label: "Menu Item Sales Summary",
    title: "Menu Item Sales Summary Report",
  },
  {
    id: "tables",
    label: "Table & Service Mode Analysis",
    title: "Table & Service Mode Analysis Report",
  },
  {
    id: "waiters",
    label: "Waiter Performance",
    title: "Waiter Performance Report",
  },
  {
    id: "payments",
    label: "Payment Mode Settlement",
    title: "Payment Mode Settlement Report",
  },
  {
    id: "returns",
    label: "Returns & Cancellations",
    title: "Returns & Cancellations Report",
  },
  {
    id: "shifts",
    label: "Cashier Shift Register (X-Report)",
    title: "Cashier Shift Register (X-Report)",
  },
  {
    id: "days",
    label: "Business Day Register (Z-Report)",
    title: "Business Day Close Register (Z-Report)",
  },
];

function isCurrencyKey(key: string) {
  return /(amount|price|revenue|sales|total|paid|bill|ticket|collected)/i.test(key);
}

function isCountKey(key: string) {
  return /(count|qty|quantity|orders|transactions|served|completed)/i.test(key);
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

function resolveCustomerDisplay(order: RestaurantOrderFormData & { customerName?: string }) {
  const custName = order.customerName || order.customer;
  if (custName && custName !== "Walk-in" && custName !== "Walk-in Customer") {
    return custName;
  }
  if (order.walkInCustomerName) {
    return order.walkInCustomerPhone
      ? `${order.walkInCustomerName} (${order.walkInCustomerPhone})`
      : order.walkInCustomerName;
  }
  return "Walk-in Customer";
}

function resolvePaidAmount(order: RestaurantOrderFormData) {
  if (Array.isArray(order.payments) && order.payments.length > 0) {
    return order.payments.reduce((sum, p) => sum + Number(p.amount || 0), 0);
  }
  if (order.status === "PAID") {
    return Number(order.totalAmount || 0);
  }
  return 0;
}

export default function RestaurantPosReportsPage() {
  const [availableReports, setAvailableReports] = useState(reportOptions);
  const [activeTab, setActiveTab] = useState<RestaurantReportTab>("orders");
  const [startDate, setStartDate] = useState("2025-01-01");
  const [endDate, setEndDate] = useState("2026-12-31");
  const [appliedDates, setAppliedDates] = useState({
    startDate: "2025-01-01",
    endDate: "2026-12-31",
  });
  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState<RestaurantOrderFormData[]>([]);
  const [shiftRecords, setShiftRecords] = useState<RestaurantPosShiftRecord[]>([]);
  const [dayRecords, setDayRecords] = useState<RestaurantPosDayRecord[]>([]);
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
    fetchMenusAction("restaurant-pos")
      .then((menus: { path?: string; name?: string; isReportMenu?: boolean }[]) => {
        if (cancelled || !Array.isArray(menus)) return;
        const reportMenus = menus.filter((m) => m.isReportMenu);
        if (reportMenus.length > 0) {
          const matched = reportMenus
            .map((m) => {
              const id = (m.path || "").split("/").pop() as RestaurantReportTab;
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

  const fetchOrdersData = useCallback(async () => {
    try {
      const response = await api.get("/api/v1/pos/restaurant/orders", {
        params: { page: 0, size: 500 },
      });
      if (response.success && response.data) {
        const payload = response.data as
          | { content?: RestaurantOrderFormData[]; data?: RestaurantOrderFormData[] }
          | RestaurantOrderFormData[];
        const records = Array.isArray(payload)
          ? payload
          : payload?.content || payload?.data || [];
        if (records.length > 0) {
          return records;
        }
      }
      return getMockRestaurantOrders();
    } catch {
      return getMockRestaurantOrders();
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetchOrdersData(),
      fetchRestaurantSessionStatus().catch(() => null),
    ])
      .then(([records, sessionData]) => {
        if (!cancelled) {
          setOrders(records);
          if (sessionData) {
            setShiftRecords(sessionData.recentShifts || []);
            setDayRecords(sessionData.recentDays || []);
          }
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
  }, [fetchOrdersData]);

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

  const dateFilteredOrders = useMemo(
    () => orders.filter((order) => inDateRange(order.orderDate)),
    [orders, inDateRange],
  );

  const rows = useMemo<RestaurantReportRow[]>(() => {
    if (activeTab === "orders") {
      return dateFilteredOrders.map((order, idx) => ({
        id: order.id ?? idx + 1,
        orderNo: order.orderNo || `ORD-${idx + 1}`,
        orderDate: order.orderDate || "—",
        orderType: order.orderType || "DINE_IN",
        tableNumber: order.tableNumber ? `Table ${order.tableNumber}` : "No Table",
        customer: resolveCustomerDisplay(order as RestaurantOrderFormData & { customerName?: string }),
        waiter:
          order.waiterName ||
          (order.waiterId ? `Waiter #${order.waiterId}` : "Unassigned"),
        status: order.status || "NEW",
        paidAmount: resolvePaidAmount(order),
        totalAmount: Number(order.totalAmount || 0),
      }));
    }

    if (activeTab === "items") {
      const itemMap = new Map<
        string,
        {
          itemName: string;
          ordersCount: number;
          quantitySold: number;
          totalRevenue: number;
        }
      >();

      dateFilteredOrders
        .filter((o) => o.status !== "CANCELLED" && o.type !== "RETURN")
        .forEach((order) => {
          const seenInOrder = new Set<string>();
          (order.details || []).forEach((line) => {
            const name = line.product || "Menu Item";
            const qty = Number(line.quantity || 0);
            const price = Number(line.unitPrice || 0);
            const lineTotal =
              line.lineTotal !== undefined && line.lineTotal !== null
                ? Number(line.lineTotal)
                : qty * price;

            const current = itemMap.get(name) || {
              itemName: name,
              ordersCount: 0,
              quantitySold: 0,
              totalRevenue: 0,
            };

            if (!seenInOrder.has(name)) {
              current.ordersCount += 1;
              seenInOrder.add(name);
            }
            current.quantitySold += qty;
            current.totalRevenue += lineTotal;
            itemMap.set(name, current);
          });
        });

      return Array.from(itemMap.values())
        .sort((a, b) => b.totalRevenue - a.totalRevenue)
        .map((entry, idx) => ({
          id: idx + 1,
          itemName: entry.itemName,
          ordersCount: entry.ordersCount,
          quantitySold: entry.quantitySold,
          avgUnitPrice:
            entry.quantitySold > 0
              ? entry.totalRevenue / entry.quantitySold
              : 0,
          totalRevenue: entry.totalRevenue,
        }));
    }

    if (activeTab === "tables") {
      const tableMap = new Map<
        string,
        {
          tableOrMode: string;
          orderType: string;
          totalOrders: number;
          paidOrders: number;
          totalRevenue: number;
        }
      >();

      dateFilteredOrders
        .filter((o) => o.status !== "CANCELLED")
        .forEach((order) => {
          const tableLabel = order.tableNumber
            ? `Table ${order.tableNumber}`
            : order.orderType || "Walk-in / Counter";
          const key = `${tableLabel}__${order.orderType || "DINE_IN"}`;
          const current = tableMap.get(key) || {
            tableOrMode: tableLabel,
            orderType: order.orderType || "DINE_IN",
            totalOrders: 0,
            paidOrders: 0,
            totalRevenue: 0,
          };

          current.totalOrders += 1;
          if (order.status === "PAID") {
            current.paidOrders += 1;
          }
          current.totalRevenue += Number(order.totalAmount || 0);
          tableMap.set(key, current);
        });

      return Array.from(tableMap.values())
        .sort((a, b) => b.totalRevenue - a.totalRevenue)
        .map((entry, idx) => ({
          id: idx + 1,
          tableOrMode: entry.tableOrMode,
          orderType: entry.orderType,
          totalOrders: entry.totalOrders,
          paidOrders: entry.paidOrders,
          totalRevenue: entry.totalRevenue,
          averageBill:
            entry.totalOrders > 0 ? entry.totalRevenue / entry.totalOrders : 0,
        }));
    }

    if (activeTab === "waiters") {
      const waiterMap = new Map<
        string,
        {
          waiterName: string;
          ordersServed: number;
          completedOrders: number;
          totalSales: number;
        }
      >();

      dateFilteredOrders
        .filter((o) => o.status !== "CANCELLED")
        .forEach((order) => {
          const waiterName =
            order.waiterName ||
            (order.waiterId ? `Waiter #${order.waiterId}` : "Counter / Self-Service");
          const current = waiterMap.get(waiterName) || {
            waiterName,
            ordersServed: 0,
            completedOrders: 0,
            totalSales: 0,
          };

          current.ordersServed += 1;
          if (["PAID", "BILLED", "SERVED"].includes(order.status)) {
            current.completedOrders += 1;
          }
          current.totalSales += Number(order.totalAmount || 0);
          waiterMap.set(waiterName, current);
        });

      return Array.from(waiterMap.values())
        .sort((a, b) => b.totalSales - a.totalSales)
        .map((entry, idx) => ({
          id: idx + 1,
          waiterName: entry.waiterName,
          ordersServed: entry.ordersServed,
          completedOrders: entry.completedOrders,
          totalSales: entry.totalSales,
          averageTicket:
            entry.ordersServed > 0 ? entry.totalSales / entry.ordersServed : 0,
        }));
    }

    if (activeTab === "payments") {
      const paymentMap = new Map<
        string,
        {
          paymentMode: string;
          transactions: number;
          totalCollected: number;
        }
      >();

      dateFilteredOrders
        .filter((o) => o.status !== "CANCELLED")
        .forEach((order) => {
          if (Array.isArray(order.payments) && order.payments.length > 0) {
            order.payments.forEach((p) => {
              const mode = p.paymentMode || "CASH";
              const current = paymentMap.get(mode) || {
                paymentMode: mode,
                transactions: 0,
                totalCollected: 0,
              };
              current.transactions += 1;
              current.totalCollected += Number(p.amount || 0);
              paymentMap.set(mode, current);
            });
          } else if (order.status === "PAID" && Number(order.totalAmount || 0) > 0) {
            const mode = "CASH";
            const current = paymentMap.get(mode) || {
              paymentMode: mode,
              transactions: 0,
              totalCollected: 0,
            };
            current.transactions += 1;
            current.totalCollected += Number(order.totalAmount || 0);
            paymentMap.set(mode, current);
          }
        });

      return Array.from(paymentMap.values())
        .sort((a, b) => b.totalCollected - a.totalCollected)
        .map((entry, idx) => ({
          id: idx + 1,
          paymentMode: entry.paymentMode,
          transactions: entry.transactions,
          totalCollected: entry.totalCollected,
        }));
    }

    if (activeTab === "shifts") {
      return shiftRecords
        .filter((sh) => inDateRange(sh.businessDate || sh.openedAt || ""))
        .map((sh) => ({
          id: sh.id,
          shiftNo: sh.shiftNo,
          businessDate: sh.businessDate || "—",
          cashierName: sh.cashierName || "Cashier",
          status: sh.status,
          openingCash: sh.openingCash,
          cashSales: sh.cashSales,
          cardSales: sh.cardSales,
          mfsSales: sh.mfsSales,
          expectedClosingCash: sh.expectedClosingCash,
          countedClosingCash: sh.status === "CLOSED" ? sh.countedClosingCash : null,
          varianceAmount: sh.status === "CLOSED" ? sh.varianceAmount : null,
        }));
    }

    if (activeTab === "days") {
      return dayRecords
        .filter((d) => inDateRange(d.businessDate))
        .map((d) => ({
          id: d.id,
          dayNo: d.dayNo,
          businessDate: d.businessDate,
          openedByName: d.openedByName || "Manager",
          closedByName: d.closedByName || "—",
          status: d.status,
          totalShiftsCount: d.totalShiftsCount,
          totalOrdersCount: d.totalOrdersCount,
          grossSalesAmount: d.grossSalesAmount,
          returnsAmount: d.returnsAmount,
          netSalesAmount: d.netSalesAmount,
        }));
    }

    return dateFilteredOrders
      .filter((order) => order.type === "RETURN" || order.status === "CANCELLED")
      .map((order, idx) => ({
        id: order.id ?? idx + 1,
        orderNo: order.orderNo || `ORD-${idx + 1}`,
        orderDate: order.orderDate || "—",
        orderType: order.orderType || "DINE_IN",
        customer: resolveCustomerDisplay(order as RestaurantOrderFormData & { customerName?: string }),
        tableNumber: order.tableNumber ? `Table ${order.tableNumber}` : "No Table",
        status: order.status || "CANCELLED",
        totalAmount: Number(order.totalAmount || 0),
      }));
  }, [activeTab, dateFilteredOrders, shiftRecords, dayRecords, inDateRange]);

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

  const paginatedData = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredData.slice(startIndex, startIndex + itemsPerPage);
  }, [currentPage, filteredData]);

  const columns = useMemo<Column<RestaurantReportRow>[]>(() => {
    if (activeTab === "orders") {
      return [
        { header: "Order No", key: "orderNo", render: (r) => <span className="font-semibold text-slate-900">{formatCellValue("orderNo", r.orderNo)}</span> },
        { header: "Order Date", key: "orderDate", render: (r) => formatCellValue("orderDate", r.orderDate) },
        { header: "Order Type", key: "orderType", render: (r) => formatCellValue("orderType", r.orderType) },
        { header: "Table", key: "tableNumber", render: (r) => formatCellValue("tableNumber", r.tableNumber) },
        { header: "Customer", key: "customer", render: (r) => formatCellValue("customer", r.customer) },
        { header: "Waiter", key: "waiter", render: (r) => formatCellValue("waiter", r.waiter) },
        { header: "Status", key: "status", render: (r) => formatCellValue("status", r.status) },
        { header: "Paid Amount", key: "paidAmount", render: (r) => <span className="font-semibold text-emerald-700">{formatCellValue("paidAmount", r.paidAmount)}</span> },
        { header: "Total Amount", key: "totalAmount", render: (r) => <span className="font-semibold text-slate-900">{formatCellValue("totalAmount", r.totalAmount)}</span> },
      ];
    }

    if (activeTab === "items") {
      return [
        { header: "Menu Item", key: "itemName", render: (r) => <span className="font-semibold text-slate-900">{formatCellValue("itemName", r.itemName)}</span> },
        { header: "Orders Count", key: "ordersCount", render: (r) => formatCellValue("ordersCount", r.ordersCount) },
        { header: "Quantity Sold", key: "quantitySold", render: (r) => formatCellValue("quantitySold", r.quantitySold) },
        { header: "Avg Unit Price", key: "avgUnitPrice", render: (r) => formatCellValue("avgUnitPrice", r.avgUnitPrice) },
        { header: "Total Revenue", key: "totalRevenue", render: (r) => <span className="font-semibold text-slate-900">{formatCellValue("totalRevenue", r.totalRevenue)}</span> },
      ];
    }

    if (activeTab === "tables") {
      return [
        { header: "Table / Mode", key: "tableOrMode", render: (r) => <span className="font-semibold text-slate-900">{formatCellValue("tableOrMode", r.tableOrMode)}</span> },
        { header: "Service Type", key: "orderType", render: (r) => formatCellValue("orderType", r.orderType) },
        { header: "Total Orders", key: "totalOrders", render: (r) => formatCellValue("totalOrders", r.totalOrders) },
        { header: "Paid Orders", key: "paidOrders", render: (r) => formatCellValue("paidOrders", r.paidOrders) },
        { header: "Average Bill", key: "averageBill", render: (r) => formatCellValue("averageBill", r.averageBill) },
        { header: "Total Revenue", key: "totalRevenue", render: (r) => <span className="font-semibold text-slate-900">{formatCellValue("totalRevenue", r.totalRevenue)}</span> },
      ];
    }

    if (activeTab === "waiters") {
      return [
        { header: "Waiter Name", key: "waiterName", render: (r) => <span className="font-semibold text-slate-900">{formatCellValue("waiterName", r.waiterName)}</span> },
        { header: "Orders Served", key: "ordersServed", render: (r) => formatCellValue("ordersServed", r.ordersServed) },
        { header: "Completed Orders", key: "completedOrders", render: (r) => formatCellValue("completedOrders", r.completedOrders) },
        { header: "Average Ticket", key: "averageTicket", render: (r) => formatCellValue("averageTicket", r.averageTicket) },
        { header: "Total Sales", key: "totalSales", render: (r) => <span className="font-semibold text-slate-900">{formatCellValue("totalSales", r.totalSales)}</span> },
      ];
    }

    if (activeTab === "payments") {
      return [
        { header: "Payment Mode", key: "paymentMode", render: (r) => <span className="font-semibold text-slate-900">{formatCellValue("paymentMode", r.paymentMode)}</span> },
        { header: "Transactions", key: "transactions", render: (r) => formatCellValue("transactions", r.transactions) },
        { header: "Total Collected", key: "totalCollected", render: (r) => <span className="font-semibold text-emerald-700">{formatCellValue("totalCollected", r.totalCollected)}</span> },
      ];
    }

    if (activeTab === "shifts") {
      return [
        { header: "Shift No", key: "shiftNo", render: (r) => <span className="font-semibold text-slate-900">{formatCellValue("shiftNo", r.shiftNo)}</span> },
        { header: "Business Date", key: "businessDate", render: (r) => formatCellValue("businessDate", r.businessDate) },
        { header: "Cashier", key: "cashierName", render: (r) => formatCellValue("cashierName", r.cashierName) },
        { header: "Status", key: "status", render: (r) => formatCellValue("status", r.status) },
        { header: "Opening Float", key: "openingCash", render: (r) => formatCellValue("openingAmount", r.openingCash) },
        { header: "Cash Sales", key: "cashSales", render: (r) => formatCellValue("cashSales", r.cashSales) },
        { header: "Card Sales", key: "cardSales", render: (r) => formatCellValue("cardSales", r.cardSales) },
        { header: "Expected Cash", key: "expectedClosingCash", render: (r) => <span className="font-semibold text-slate-900">{formatCellValue("expectedAmount", r.expectedClosingCash)}</span> },
        { header: "Counted Cash", key: "countedClosingCash", render: (r) => formatCellValue("countedAmount", r.countedClosingCash) },
        { header: "Variance", key: "varianceAmount", render: (r) => <span className="font-semibold">{formatCellValue("varianceAmount", r.varianceAmount)}</span> },
      ];
    }

    if (activeTab === "days") {
      return [
        { header: "Day No", key: "dayNo", render: (r) => <span className="font-semibold text-slate-900">{formatCellValue("dayNo", r.dayNo)}</span> },
        { header: "Business Date", key: "businessDate", render: (r) => formatCellValue("businessDate", r.businessDate) },
        { header: "Opened By", key: "openedByName", render: (r) => formatCellValue("openedByName", r.openedByName) },
        { header: "Closed By", key: "closedByName", render: (r) => formatCellValue("closedByName", r.closedByName) },
        { header: "Status", key: "status", render: (r) => formatCellValue("status", r.status) },
        { header: "Shifts", key: "totalShiftsCount", render: (r) => formatCellValue("totalShiftsCount", r.totalShiftsCount) },
        { header: "Orders", key: "totalOrdersCount", render: (r) => formatCellValue("totalOrdersCount", r.totalOrdersCount) },
        { header: "Gross Sales", key: "grossSalesAmount", render: (r) => <span className="font-semibold text-emerald-700">{formatCellValue("grossSalesAmount", r.grossSalesAmount)}</span> },
        { header: "Returns", key: "returnsAmount", render: (r) => <span className="font-semibold text-rose-600">{formatCellValue("returnsAmount", r.returnsAmount)}</span> },
        { header: "Net Sales", key: "netSalesAmount", render: (r) => <span className="font-bold text-slate-900">{formatCellValue("netSalesAmount", r.netSalesAmount)}</span> },
      ];
    }

    return [
      { header: "Order No", key: "orderNo", render: (r) => <span className="font-semibold text-slate-900">{formatCellValue("orderNo", r.orderNo)}</span> },
      { header: "Order Date", key: "orderDate", render: (r) => formatCellValue("orderDate", r.orderDate) },
      { header: "Order Type", key: "orderType", render: (r) => formatCellValue("orderType", r.orderType) },
      { header: "Customer", key: "customer", render: (r) => formatCellValue("customer", r.customer) },
      { header: "Table", key: "tableNumber", render: (r) => formatCellValue("tableNumber", r.tableNumber) },
      { header: "Status", key: "status", render: (r) => formatCellValue("status", r.status) },
      { header: "Amount", key: "totalAmount", render: (r) => <span className="font-semibold text-rose-700">{formatCellValue("totalAmount", r.totalAmount)}</span> },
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
    const records = await fetchOrdersData();
    setOrders(records);
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">
              Restaurant POS Reports
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              Analyze dine-in, takeaway, delivery orders, menu item velocity, table utilization, and payment collections.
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
