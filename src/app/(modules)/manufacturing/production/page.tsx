"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import type { ManufacturingOrderRecord } from "@/types/production/manufacturing-order";
import {
  calculateRemainingQuantity,
  fetchCompletableManufacturingOrders,
} from "@/services/production/production-completion-service";

const ITEMS_PER_PAGE = 10;

function getStatusVariant(status: string) {
  return status === "IN_PROGRESS" ? "blue" : "neutral";
}

function getQcStatusVariant(qcStatus?: string) {
  if (qcStatus === "PASSED") return "success";
  if (qcStatus === "PARTIALLY_PASSED") return "warning";
  if (qcStatus === "FAILED") return "error";
  return "neutral";
}

function matchesSearch(record: ManufacturingOrderRecord, searchTerm: string) {
  const normalizedSearch = searchTerm.trim().toLowerCase();
  if (!normalizedSearch) return true;

  return [
    record.orderNo,
    record.orderDate,
    record.finishedGoodName,
    record.finishedGoodSku,
    record.bomLabel,
    record.productionWarehouseName,
    record.productionWarehouseCode,
    record.status,
  ].some((value) => String(value || "").toLowerCase().includes(normalizedSearch));
}

export default function ProductionCompletionPage() {
  const router = useRouter();
  const [data, setData] = useState<ManufacturingOrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm] = useState("");
  const [totalItems, setTotalItems] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [errorMessage, setErrorMessage] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    async function fetchOrders() {
      try {
        setLoading(true);
        setErrorMessage("");

        const result = await fetchCompletableManufacturingOrders({
          page: currentPage,
          limit: ITEMS_PER_PAGE,
          search: searchTerm,
        });
        if (cancelled) return;
        setData(result.data);
        setTotalItems(result.total || result.data.length);
      } catch (error) {
        console.error("Failed to load:", error);
        if (!cancelled) {
          setData([]);
          setTotalItems(0);
          setErrorMessage(error instanceof Error ? error.message : "Failed to load.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void fetchOrders();
    return () => {
      cancelled = true;
    };
  }, [currentPage, searchTerm, reloadKey]);

  const loadRecords = useCallback(() => {
    setReloadKey((prev) => prev + 1);
  }, []);

  const totalPages = Math.max(1, Math.ceil(totalItems / ITEMS_PER_PAGE));

  const paginatedData = useMemo(
    () => data.filter((record) => matchesSearch(record, searchTerm)),
    [data, searchTerm],
  );

  const columns = useMemo<Column<ManufacturingOrderRecord>[]>(
    () => [
      {
        header: "Order No",
        key: "orderNo",
        render: (record) => (
          <div className="flex flex-col">
            <span className="font-semibold leading-tight text-slate-900">
              {record.orderNo || `Order #${record.id}`}
            </span>
            <span className="text-[11px] text-slate-500">
              {record.orderDate || "—"}
            </span>
          </div>
        ),
      },
      {
        header: "Finished Good",
        key: "finishedGoodName",
        render: (record) => (
          <div className="flex flex-col">
            <span className="font-semibold text-indigo-700">
              {record.finishedGoodName || "Product name unavailable"}
            </span>
            {record.finishedGoodSku && (
              <span className="text-[11px] text-slate-500">
                {record.finishedGoodSku}
              </span>
            )}
          </div>
        ),
      },
      {
        header: "BOM",
        key: "bomLabel",
        render: (record) => (
          <div className="flex flex-col">
            <span className="font-semibold text-slate-700">
              {record.bomLabel || "BOM name unavailable"}
            </span>
            {record.bomCode && (
              <span className="text-[11px] text-slate-500">{record.bomCode}</span>
            )}
          </div>
        ),
      },
      {
        header: "Warehouse",
        key: "productionWarehouseName",
        render: (record) => (
          <div className="flex flex-col">
            <span className="font-medium text-slate-700">
              {record.productionWarehouseName || "Warehouse name unavailable"}
            </span>
            {record.productionWarehouseCode && (
              <span className="text-[11px] text-slate-500">
                {record.productionWarehouseCode}
              </span>
            )}
          </div>
        ),
      },
      {
        header: "Planned Qty",
        key: "plannedQuantity",
        render: (record) => (
          <span className="font-medium text-slate-600">
            {record.plannedQuantity ?? "—"}
          </span>
        ),
      },
      {
        header: "Produced Qty",
        key: "producedQuantity",
        render: (record) => (
          <span className="font-bold text-green-600">
            {record.producedQuantity ?? "—"}
          </span>
        ),
      },
      {
        header: "Remaining",
        key: "remainingQuantity",
        render: (record) => (
          <span className="font-bold text-slate-700">
            {calculateRemainingQuantity(record)}
          </span>
        ),
      },
      {
        header: "Status",
        key: "status",
        render: (record) => (
          <Badge variant={getStatusVariant(record.status)}>{record.status}</Badge>
        ),
      },
      {
        header: "QC Status",
        key: "qcStatus",
        render: (record) => (
          <Badge variant={getQcStatusVariant(record.qcStatus)}>
            {(record.qcStatus || "PENDING").replace(/_/g, " ")}
          </Badge>
        ),
      },
      {
        header: "Action",
        key: "completeAction",
        render: (record) => (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                router.push(`/manufacturing/qc/new?manufacturingOrderId=${record.id}`)
              }
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold uppercase text-slate-700 transition-colors hover:bg-slate-50"
            >
              <ShieldCheck size={14} /> QC
            </button>
            <button
              type="button"
              onClick={() => router.push(`/manufacturing/production/${record.id}`)}
              className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-bold uppercase text-white transition-colors hover:bg-indigo-700"
            >
              <CheckCircle2 size={14} /> Complete
            </button>
          </div>
        ),
      },
    ],
    [router],
  );

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Production Completion
          </h1>
          <p className="text-xs font-medium text-slate-500">
            Record production completion for eligible Manufacturing Orders.
          </p>
        </div>
      </div>

      

      {errorMessage && (
        <div className="mb-6 flex items-center justify-between gap-4 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={loadRecords}
            className="shrink-0 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-bold uppercase text-red-600 hover:bg-red-50"
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="py-5">
          <div className="z-50 h-1 w-full overflow-hidden bg-gray-200">
            <div className="h-full animate-linear-loading bg-blue-100" />
          </div>
          <div className="animate-pulse py-20 text-center text-sm text-slate-400">
            Synchronizing with server...
          </div>
        </div>
      ) : (
        <DataTable
          columns={columns}
          data={paginatedData}
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
          totalItems={totalItems}
          itemsPerPage={ITEMS_PER_PAGE}
        />
      )}
    </div>
  );
}
