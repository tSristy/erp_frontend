"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Badge } from "@/components/ui/Badge";
import SearchableSelect from "@/components/ui/SearchableSelect";
import {
  Plus,
  Search,
  RefreshCw,
  ArrowDownLeft,
  ArrowUpRight,
  Wrench,
  Package,
  UserCheck,
  FileText,
  ExternalLink,
} from "lucide-react";
import type {
  TechnicianStockBalanceItem,
  TechnicianStockMovementRecord,
} from "@/types/service-crm/technician-stock";
import {
  calculateTechnicianStockBalances,
  detectFieldTechnicianWarehouseId,
  getSavedFieldWarehouseId,
  setSavedFieldWarehouseId,
} from "@/services/service-crm/technician-stock-service";
import { fetchWarehouseOptions } from "@/services/inventory/warehouse-service";
import { fetchEmployeeOptions } from "@/services/hr/employee-service";
import { fetchProductOptions } from "@/services/inventory/product-service";

type ActiveTab = "balances" | "movements";

export default function TechnicianStockPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<ActiveTab>("balances");
  const [balances, setBalances] = useState<TechnicianStockBalanceItem[]>([]);
  const [movements, setMovements] = useState<TechnicianStockMovementRecord[]>(
    [],
  );
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedTechnicianId, setSelectedTechnicianId] = useState("");
  const [hideZeroBalance, setHideZeroBalance] = useState(false);

  const [warehouses, setWarehouses] = useState<
    { value: string; label: string; meta?: string }[]
  >([]);
  const [employees, setEmployees] = useState<
    { value: string; label: string; meta?: string }[]
  >([]);
  const [fieldWarehouseId, setFieldWarehouseId] = useState<string>("");

  const [currentPage, setCurrentPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const itemsPerPage = 10;

  useEffect(() => {
    let cancelled = false;
    async function loadData() {
      try {
        setLoading(true);
        const [whList, empList, prodList] = await Promise.all([
          fetchWarehouseOptions().catch(() => []),
          fetchEmployeeOptions().catch(() => []),
          fetchProductOptions().catch(() => []),
        ]);

        if (cancelled) return;
        setWarehouses(whList);
        setEmployees(empList);

        const savedWhId = getSavedFieldWarehouseId();
        const detectedWhId =
          savedWhId && whList.some((w) => String(w.value) === String(savedWhId))
            ? savedWhId
            : detectFieldTechnicianWarehouseId(whList);

        if (detectedWhId && !fieldWarehouseId) {
          setFieldWarehouseId(detectedWhId);
        }

        const empMap = Object.fromEntries(
          empList.map((e) => [String(e.value), e.label]),
        );
        const whMap = Object.fromEntries(
          whList.map((w) => [String(w.value), w.label]),
        );
        const prodMap = Object.fromEntries(
          prodList.map((p) => [String(p.value), p.label]),
        );

        const ledger = await calculateTechnicianStockBalances({
          employeeMap: empMap,
          warehouseMap: whMap,
          productMap: prodMap,
        });

        if (!cancelled) {
          setBalances(ledger.balances);
          setMovements(ledger.movements);
        }
      } catch (error) {
        console.error("Error loading technician stock data:", error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void loadData();
    return () => {
      cancelled = true;
    };
  }, [fieldWarehouseId, reloadKey]);

  const handleFieldWarehouseChange = (val: string) => {
    setFieldWarehouseId(val);
    if (val) {
      setSavedFieldWarehouseId(val);
    }
  };

  const technicianOptions = useMemo(() => {
    const map = new Map<string, string>();
    employees.forEach((e) => {
      map.set(String(e.value), e.label);
    });
    balances.forEach((b) => {
      if (b.technicianId && !map.has(String(b.technicianId))) {
        map.set(String(b.technicianId), b.technicianName);
      }
    });
    return [
      { value: "", label: "All Technicians" },
      ...Array.from(map.entries()).map(([value, label]) => ({
        value,
        label,
      })),
    ];
  }, [employees, balances]);

  const warehouseOptions = useMemo(
    () => [
      { value: "", label: "All / Auto-Detect Field Warehouse" },
      ...warehouses.map((w) => ({
        value: String(w.value),
        label: w.label,
      })),
    ],
    [warehouses],
  );

  const filteredBalances = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return balances.filter((item) => {
      if (
        selectedTechnicianId &&
        String(item.technicianId) !== String(selectedTechnicianId)
      ) {
        return false;
      }
      if (hideZeroBalance && item.inHandQuantity <= 0) {
        return false;
      }
      if (!q) return true;
      return (
        item.technicianName.toLowerCase().includes(q) ||
        item.productName.toLowerCase().includes(q) ||
        (item.variantLabel || "").toLowerCase().includes(q)
      );
    });
  }, [balances, selectedTechnicianId, hideZeroBalance, searchTerm]);

  const filteredMovements = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return movements.filter((m) => {
      if (
        selectedTechnicianId &&
        String(m.technicianId) !== String(selectedTechnicianId)
      ) {
        return false;
      }
      if (!q) return true;
      const lineMatch = (m.lines || []).some(
        (l) =>
          (l.productName || "").toLowerCase().includes(q) ||
          (l.variantLabel || "").toLowerCase().includes(q),
      );
      return (
        m.movementNo.toLowerCase().includes(q) ||
        (m.technicianName || "").toLowerCase().includes(q) ||
        (m.stockTransferNo || "").toLowerCase().includes(q) ||
        lineMatch
      );
    });
  }, [movements, selectedTechnicianId, searchTerm]);

  const summary = useMemo(() => {
    const activeTechIds = new Set(
      filteredBalances
        .filter((b) => b.inHandQuantity > 0)
        .map((b) => b.technicianId),
    );
    const totalIssued = filteredBalances.reduce(
      (sum, b) => sum + b.quantityIssuedToTech,
      0,
    );
    const totalConsumed = filteredBalances.reduce(
      (sum, b) => sum + b.quantityConsumedOnJobs,
      0,
    );
    const totalReturned = filteredBalances.reduce(
      (sum, b) => sum + b.quantityReturnedToStore,
      0,
    );
    const totalInHand = filteredBalances.reduce(
      (sum, b) => sum + Math.max(0, b.inHandQuantity),
      0,
    );
    return {
      activeTechnicians: activeTechIds.size,
      totalIssued,
      totalConsumed,
      totalReturned,
      totalInHand,
    };
  }, [filteredBalances]);

  const balanceColumns = useMemo<Column<TechnicianStockBalanceItem>[]>(
    () => [
      {
        header: "Technician",
        key: "technicianName",
        render: (row) => (
          <div>
            <p className="font-semibold text-gray-900">{row.technicianName}</p>
            <p className="text-xs text-gray-500">ID: #{row.technicianId}</p>
          </div>
        ),
      },
      {
        header: "Spare Part / Item",
        key: "productName",
        render: (row) => (
          <div>
            <p className="font-medium text-gray-900">{row.productName}</p>
            {row.variantLabel && row.variantLabel !== "Standard" && (
              <p className="text-xs text-gray-500">
                Variant: {row.variantLabel}
              </p>
            )}
          </div>
        ),
      },
      {
        header: "Issued to Tech (+)",
        key: "quantityIssuedToTech",
        render: (row) => (
          <span className="font-medium text-blue-700">
            {row.quantityIssuedToTech}
          </span>
        ),
      },
      {
        header: "Used on Jobs (-)",
        key: "quantityConsumedOnJobs",
        render: (row) => (
          <span className="font-medium text-purple-700">
            {row.quantityConsumedOnJobs}
          </span>
        ),
      },
      {
        header: "Returned to Store (-)",
        key: "quantityReturnedToStore",
        render: (row) => (
          <span className="font-medium text-amber-700">
            {row.quantityReturnedToStore}
          </span>
        ),
      },
      {
        header: "In-Hand Balance",
        key: "inHandQuantity",
        render: (row) => (
          <Badge
            variant={
              row.inHandQuantity > 0
                ? "success"
                : row.inHandQuantity === 0
                  ? "neutral"
                  : "error"
            }
          >
            {row.inHandQuantity} in hand
          </Badge>
        ),
      },
      {
        header: "Field Warehouse",
        key: "fieldWarehouseName",
        render: (row) => (
          <span className="text-xs text-gray-600">
            {row.fieldWarehouseName}
          </span>
        ),
      },
      {
        header: "Quick Actions",
        key: "actions",
        render: (row) => (
          <div
            className="flex items-center gap-1.5"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="inline-flex items-center rounded-lg px-2.5 py-1.5 text-xs font-semibold text-accent-blue hover:bg-blue-50"
              onClick={() =>
                router.push(
                  `/service-crm/servicepartsrequisitions/new?requestedById=${encodeURIComponent(
                    row.technicianId,
                  )}&warehouseId=${encodeURIComponent(
                    fieldWarehouseId || row.fieldWarehouseId,
                  )}&productId=${encodeURIComponent(
                    row.productId,
                  )}&variantId=${encodeURIComponent(row.variantId || "")}`,
                )
              }
            >
              <Wrench className="w-3.5 h-3.5 mr-1" />
              Use on Job
            </button>
            <button
              type="button"
              className="inline-flex items-center rounded-lg px-2.5 py-1.5 text-xs font-semibold text-amber-700 hover:bg-amber-50"
              onClick={() =>
                router.push(
                  `/service-crm/technician-stock/new?type=KIT_RETURN&technicianId=${encodeURIComponent(
                    row.technicianId,
                  )}&productId=${encodeURIComponent(
                    row.productId,
                  )}&variantId=${encodeURIComponent(row.variantId || "")}`,
                )
              }
            >
              <ArrowUpRight className="w-3.5 h-3.5 mr-1" />
              Return
            </button>
          </div>
        ),
      },
    ],
    [fieldWarehouseId, router],
  );

  const movementColumns = useMemo<Column<TechnicianStockMovementRecord>[]>(
    () => [
      {
        header: "Movement No",
        key: "movementNo",
        render: (row) => (
          <span className="font-semibold text-gray-900">{row.movementNo}</span>
        ),
      },
      {
        header: "Date",
        key: "movementDate",
        render: (row) =>
          row.movementDate
            ? new Date(row.movementDate).toLocaleDateString()
            : "-",
      },
      {
        header: "Type",
        key: "movementType",
        render: (row) =>
          row.movementType === "KIT_ISSUE" ? (
            <Badge variant="blue">KIT ISSUE (Store → Tech)</Badge>
          ) : (
            <Badge variant="warning">KIT RETURN (Tech → Store)</Badge>
          ),
      },
      {
        header: "Technician",
        key: "technicianName",
        render: (row) => (
          <span className="font-medium text-gray-900">
            {row.technicianName || `Tech #${row.technicianId}`}
          </span>
        ),
      },
      {
        header: "Warehouse Route",
        key: "warehouseRoute",
        render: (row) =>
          row.movementType === "KIT_ISSUE" ? (
            <span className="text-xs text-gray-600">
              {row.mainWarehouseName || `#${row.mainWarehouseId}`} →{" "}
              {row.fieldWarehouseName || `#${row.fieldWarehouseId}`}
            </span>
          ) : (
            <span className="text-xs text-gray-600">
              {row.fieldWarehouseName || `#${row.fieldWarehouseId}`} →{" "}
              {row.mainWarehouseName || `#${row.mainWarehouseId}`}
            </span>
          ),
      },
      {
        header: "Spare Parts",
        key: "lines",
        render: (row) => (
          <div className="space-y-0.5">
            {(row.lines || []).map((l, idx) => (
              <div key={idx} className="text-xs text-gray-700">
                <span className="font-medium">
                  {l.productName || `Part #${l.productId}`}
                </span>
                {l.variantLabel ? ` (${l.variantLabel})` : ""} ×{" "}
                <span className="font-semibold">{l.quantity}</span>
              </div>
            ))}
          </div>
        ),
      },
      {
        header: "Inventory Transfer",
        key: "stockTransferNo",
        render: (row) =>
          row.stockTransferId ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                router.push(`/inventory/transfers/${row.stockTransferId}`);
              }}
              className="inline-flex items-center gap-1 text-xs font-medium text-accent-blue hover:underline"
            >
              {row.stockTransferNo || "View Transfer"}
              <ExternalLink className="w-3 h-3" />
            </button>
          ) : (
            <span className="text-xs text-gray-400">
              {row.stockTransferNo || "-"}
            </span>
          ),
      },
    ],
    [router],
  );

  const activeData =
    activeTab === "balances" ? filteredBalances : filteredMovements;
  const totalPages = Math.max(1, Math.ceil(activeData.length / itemsPerPage));
  const paginatedBalances = filteredBalances.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage,
  );
  const paginatedMovements = filteredMovements.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage,
  );

  return (
    <div className="min-h-screen bg-white p-10 font-sans space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Technician Stock
          </h1>
          <p className="text-xs font-medium text-slate-500 mt-1">
            Service CRM · Technician Stock
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() =>
              router.push("/service-crm/technician-stock/new?type=KIT_RETURN")
            }
            className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-bold uppercase text-slate-700 transition-all hover:bg-slate-50"
          >
            <ArrowUpRight className="w-4 h-4 text-amber-600" />
            Return Parts
          </button>
          <button
            type="button"
            onClick={() =>
              router.push("/service-crm/technician-stock/new?type=KIT_ISSUE")
            }
            className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700"
          >
            <Plus className="w-4 h-4" />
            Issue Parts
          </button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-gray-500">
              Technicians Holding Stock
            </p>
            <p className="text-xl font-bold text-gray-900">
              {summary.activeTechnicians}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Package className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-gray-500">
              Net In-Hand Parts (With Techs)
            </p>
            <p className="text-xl font-bold text-emerald-700">
              {summary.totalInHand}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
            <Wrench className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-gray-500">
              Consumed on Service Jobs
            </p>
            <p className="text-xl font-bold text-purple-700">
              {summary.totalConsumed}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <ArrowDownLeft className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-gray-500">
              Total Issued / Returned
            </p>
            <p className="text-xl font-bold text-gray-900">
              {summary.totalIssued}{" "}
              <span className="text-xs font-normal text-gray-500">
                issued / {summary.totalReturned} returned
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* Filters & Tabs */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-100 pb-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setActiveTab("balances");
                setCurrentPage(1);
              }}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
                activeTab === "balances"
                  ? "bg-accent-blue text-white shadow-sm"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              Technician In-Hand Balances ({filteredBalances.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab("movements");
                setCurrentPage(1);
              }}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
                activeTab === "movements"
                  ? "bg-accent-blue text-white shadow-sm"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              Kit Issue & Return Log ({filteredMovements.length})
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => router.push("/inventory/reports")}
              className="inline-flex items-center rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <FileText className="w-3.5 h-3.5 mr-1.5" />
              Warehouse Stock Report
            </button>
            <button
              type="button"
              onClick={() => setReloadKey((k) => k + 1)}
              className="inline-flex items-center rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 mr-1.5 ${loading ? "animate-spin" : ""}`}
              />
              Refresh
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          <div className="relative">
            <label className="block text-xs font-medium text-gray-600 mb-1">
              Search
            </label>
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search technician or part..."
                className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-accent-blue/20 focus:border-accent-blue transition-all"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">
              Technician
            </label>
            <SearchableSelect
              value={selectedTechnicianId}
              onChange={(e) => {
                setSelectedTechnicianId(e.target.value);
                setCurrentPage(1);
              }}
              options={technicianOptions}
              placeholder="All Technicians"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">
              Field Warehouse
            </label>
            <SearchableSelect
              value={fieldWarehouseId}
              onChange={(e) => handleFieldWarehouseChange(e.target.value)}
              options={warehouseOptions}
              placeholder="Select Field Warehouse..."
            />
          </div>

          {activeTab === "balances" && (
            <div className="flex items-center h-10">
              <label className="inline-flex items-center gap-2 text-sm text-gray-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={hideZeroBalance}
                  onChange={(e) => {
                    setHideZeroBalance(e.target.checked);
                    setCurrentPage(1);
                  }}
                  className="rounded border-gray-300 text-accent-blue focus:ring-accent-blue"
                />
                In-hand &gt; 0 only
              </label>
            </div>
          )}
        </div>
      </div>

      {/* Main DataTable */}
      {loading ? (
        <div className="rounded-2xl border border-slate-100 bg-white px-6 py-20 text-center text-sm text-slate-400 shadow-sm">
          Loading technician spare parts stock...
        </div>
      ) : activeTab === "balances" ? (
        <DataTable
          columns={balanceColumns}
          data={paginatedBalances}
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
          totalItems={filteredBalances.length}
          itemsPerPage={itemsPerPage}
        />
      ) : (
        <DataTable
          columns={movementColumns}
          data={paginatedMovements}
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
          totalItems={filteredMovements.length}
          itemsPerPage={itemsPerPage}
        />
      )}
    </div>
  );
}
