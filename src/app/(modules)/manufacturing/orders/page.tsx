"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import type { ManufacturingOrderRecord } from "@/types/production/manufacturing-order";
import {
  deleteManufacturingOrder,
  fetchManufacturingOrders,
} from "@/services/production/manufacturing-order-service";

function getStatusVariant(status: string) {
  if (status === "COMPLETED") return "success";
  if (status === "IN_PROGRESS") return "blue";
  if (status === "CANCELLED") return "error";
  return "neutral";
}

function getQcStatusVariant(qcStatus?: string) {
  if (qcStatus === "PASSED") return "success";
  if (qcStatus === "PARTIALLY_PASSED") return "warning";
  if (qcStatus === "FAILED") return "error";
  return "neutral";
}

const columns: Column<ManufacturingOrderRecord>[] = [
  {
    header: "Order No",
    key: "orderNo",
    render: (record) => (
      <div className="flex flex-col">
        <span className="font-semibold leading-tight text-slate-900">
          {record.orderNo || `Order #${record.id}`}
        </span>
        <span className="text-[11px] text-slate-500">{record.orderDate || "—"}</span>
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
          <span className="text-[11px] text-slate-500">{record.finishedGoodSku}</span>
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
];

export default function ManufacturingOrdersPage() {
  const router = useRouter();
  const [data, setData] = useState<ManufacturingOrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const itemsPerPage = 10;
  const permissions = [
    "manufacturing-create",
    "manufacturing-edit",
    "manufacturing-view",
    "manufacturing-delete",
  ];
  const canCreate = permissions.includes("manufacturing-create");
  const canEdit = permissions.includes("manufacturing-edit");
  const canDelete = permissions.includes("manufacturing-delete");

  useEffect(() => {
    let cancelled = false;
    async function fetchOrders() {
      try {
        setLoading(true);
        setErrorMessage("");

        const result = await fetchManufacturingOrders({
          page: currentPage,
          limit: itemsPerPage,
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

  const loadRecords = useCallback(async () => {
    setReloadKey((prev) => prev + 1);
  }, []);

  const isPlannedRecord = (record?: ManufacturingOrderRecord) =>
    String(record?.status || "").toUpperCase() === "PLANNED";

  const goToManage = (mode: "create" | "edit" | "view", id?: string | number, record?: ManufacturingOrderRecord) => {
    if (mode === "create") {
      router.push("/manufacturing/orders/new");
      return;
    }

    if (!id) return;

    const effectiveMode = mode === "edit" && record && !isPlannedRecord(record) ? "view" : mode;
    router.push(`/manufacturing/orders/${id}${effectiveMode === "view" ? "?mode=view" : ""}`);
  };

  const handleDelete = async (record: ManufacturingOrderRecord) => {
    if (!isPlannedRecord(record)) {
      setErrorMessage("Only PLANNED manufacturing orders can be deleted.");
      return;
    }
    const displayName = record.orderNo || `Manufacturing Order #${record.id}`;
    if (!window.confirm(`Delete ${displayName}?`)) return;

    try {
      setErrorMessage("");
      await deleteManufacturingOrder(record.id);
      await loadRecords();
    } catch (error) {
      console.error("Failed to delete Manufacturing Order:", error);
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Failed to delete Manufacturing Order.",
      );
    }
  };

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Manufacturing Orders
          </h1>
          <p className="text-xs font-medium text-slate-500">
            Manage planned production using real BOM, product, and warehouse records.
          </p>
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={() => goToManage("create")}
            className="flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2 text-xs font-bold uppercase text-white shadow-sm transition-all hover:bg-indigo-700"
          >
            <Plus size={16} strokeWidth={3} />
            New Order
          </button>
        )}
      </div>

      

      {errorMessage && (
        <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
          {errorMessage}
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
          data={data}
          currentPage={currentPage}
          totalPages={Math.max(1, Math.ceil(totalItems / itemsPerPage))}
          onPageChange={setCurrentPage}
          totalItems={totalItems}
          itemsPerPage={itemsPerPage}
          onEdit={canEdit ? (record) => goToManage("edit", record.id, record) : undefined}
          onView={(record) => goToManage("view", record.id, record)}
          onDelete={canDelete ? handleDelete : undefined}
          canEditRow={isPlannedRecord}
          canDeleteRow={isPlannedRecord}
        />
      )}
    </div>
  );
}
