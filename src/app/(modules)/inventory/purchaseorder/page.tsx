"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Filter, Plus, Search, X } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import type { PurchaseOrderRecord } from "@/types/inventory/purchase-order";
import { fetchPurchaseOrders } from "@/services/inventory/purchase-order-service";

const columns: Column<PurchaseOrderRecord>[] = [
  {
    header: "PO No",
    key: "poNo",
    render: (record) => (
      <span className="font-semibold leading-tight text-slate-900">
        {formatValue(record.poNo)}
      </span>
    ),
  },
  {
    header: "Date",
    key: "poDate",
    render: (record) => <span className="text-slate-500">{formatValue(record.poDate)}</span>,
  },
  {
    header: "Vendor",
    key: "vendor",
    render: (record) => <span className="text-slate-500">{formatValue(record.vendor)}</span>,
  },
  {
    header: "Warehouse",
    key: "warehouse",
    render: (record) => <span className="text-slate-500">{formatValue(record.warehouse)}</span>,
  },
  {
    header: "Status",
    key: "status",
    render: (record) => <Badge variant={getBadgeVariant(record.status)}>{formatValue(record.status)}</Badge>,
  },
  {
    header: "Total",
    key: "totalAmount",
    render: (record) => (
      <span className="font-mono text-sm text-slate-600">
        {Number(record.totalAmount ?? 0).toLocaleString()}
      </span>
    ),
  },
];

function getBadgeVariant(value: string | number | boolean | undefined) {
  const normalized = String(value ?? "").toLowerCase();

  if (["active", "completed", "posted", "approved", "true"].includes(normalized)) return "success" as const;
  if (["draft", "pending"].includes(normalized)) return "warning" as const;
  if (["cancelled", "inactive", "false"].includes(normalized)) return "neutral" as const;

  return "blue" as const;
}

function formatValue(value: string | number | boolean | undefined) {
  if (typeof value === "boolean") return value ? "Active" : "Inactive";
  return String(value ?? "—");
}

export default function PurchaseOrderPage() {
  const router = useRouter();
  const [data, setData] = useState<PurchaseOrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const itemsPerPage = 10;
  const permissions = ["inventory-create", "inventory-view"];
  const canCreate = permissions.includes("inventory-create");

  const loadRecords = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMessage("");
      const result = await fetchPurchaseOrders({ page: currentPage, limit: itemsPerPage, search: searchTerm });
      setData(result.data);
      setTotalItems(result.total);
    } catch (error) {
      console.error("Failed to fetch purchase orders:", error);
      setData([]);
      setTotalItems(0);
      setErrorMessage(error instanceof Error ? error.message : "Failed to fetch purchase orders.");
    } finally {
      setLoading(false);
    }
  }, [currentPage, searchTerm]);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  const goToManage = (mode: "create" | "view" | "edit", id?: number | string) => {
    if (mode === "create") {
      router.push("/inventory/purchaseorder/new");
      return;
    }

    if (!id) return;
    router.push(`/inventory/purchaseorder/${id}${mode === "edit" ? "?mode=edit" : ""}`);
  };

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Purchase Order</h1>
          <p className="text-xs font-medium text-slate-500">Create and view purchase orders from backend.</p>
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={() => goToManage("create")}
            className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700 hover:cursor-pointer"
          >
            <Plus size={16} strokeWidth={3} />
            Create new
          </button>
        )}
      </div>

      {errorMessage && (
        <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
          {errorMessage}
        </div>
      )}

      <div className="relative mb-6">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
        <input
          type="text"
          value={searchTerm}
          onChange={(event) => {
            setSearchTerm(event.target.value);
            setCurrentPage(1);
          }}
          placeholder="Search by PO number, vendor or status..."
          className="w-full max-w-lg rounded-xl border border-slate-200 bg-white py-2.5 pl-12 pr-4 text-sm shadow-sm outline-none transition-all focus:border-accent-blue"
        />
      </div>

      <div className="mb-8 flex items-center gap-2">
        <button className="rounded-lg border border-slate-200 p-2 text-slate-500 transition-colors hover:bg-slate-50">
          <Filter size={18} />
        </button>
        <div className="flex items-center gap-2 rounded-full bg-accent-blue px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-white">
          API Connected <X size={14} className="cursor-pointer" />
        </div>
        {["Status", "Vendor"].map((filter) => (
          <button
            key={filter}
            className="flex items-center gap-2 rounded-full border border-slate-200 px-4 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50"
          >
            {filter} <ChevronDown size={14} />
          </button>
        ))}
      </div>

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
          onEdit={(record) => goToManage("edit", record.id)}
          onView={(record) => goToManage("view", record.id)}
          onPrint={(record) => window.open(`/print/inventory/purchase-order/${record.id}`, '_blank')}
        />
      )}
    </div>
  );
}
