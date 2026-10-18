"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import type { ServicePartsRequisitionRecord } from "@/types/service-crm/service-parts-requisition";
import { searchServicePartsRequisitions, deleteServicePartsRequisition } from "@/services/service-crm/service-parts-requisition-service";
import { fetchEmployeeOptions } from "@/services/hr/employee-service";

export default function PartsRequisitionsPage() {
  const router = useRouter();
  const [data, setData] = useState<ServicePartsRequisitionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [employeeMap, setEmployeeMap] = useState<Record<string, string>>({});
  const [reloadKey, setReloadKey] = useState(0);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const itemsPerPage = 10;

  useEffect(() => {
    fetchEmployeeOptions()
      .then((opts) => {
        const map: Record<string, string> = {};
        opts.forEach((o) => {
          map[o.value] = o.label;
        });
        setEmployeeMap(map);
      })
      .catch(console.error);
  }, []);

  const columns = useMemo<Column<ServicePartsRequisitionRecord>[]>(() => [
    {
      header: "ID",
      key: "id",
      render: (record) => (
        <span className="font-mono text-xs font-semibold text-slate-500">
          #{record.id}
        </span>
      ),
    },
    {
      header: "Service Order",
      key: "serviceOrder",
      render: (record) => (
        <span className="font-semibold text-slate-800">
          {record.serviceOrder?.orderNumber || (record.serviceOrderId ? `#${record.serviceOrderId}` : "—")}
        </span>
      ),
    },
    {
      header: "Requested By",
      key: "requestedBy",
      render: (record) => (
        <span className="font-medium text-slate-800">
          {record.requestedById
            ? employeeMap[String(record.requestedById)] || `Emp #${record.requestedById}`
            : "—"}
        </span>
      ),
    },
    {
      header: "Warehouse",
      key: "warehouse",
      render: (record) => (
        <span className="text-slate-600">
          {record.warehouse?.name || (record.warehouseId ? `#${record.warehouseId}` : "—")}
        </span>
      ),
    },
    {
      header: "Status",
      key: "status",
      render: (record) => (
        <Badge
          variant={
            record.status === "ISSUED"
              ? "success"
              : record.status === "CANCELLED"
                ? "error"
                : record.status === "PARTIALLY_ISSUED"
                  ? "warning"
                  : "blue"
          }
        >
          {record.status || "—"}
        </Badge>
      ),
    },
  ], [employeeMap]);

  useEffect(() => {
    let cancelled = false;

    async function loadRecords() {
      try {
        setLoading(true);
        setError("");

        const result = await searchServicePartsRequisitions({
          page: currentPage,
          limit: itemsPerPage,
          search: searchTerm,
        });

        if (!cancelled) {
          setData(result.data);
          setTotalItems(result.total);
        }
      } catch (err) {
        if (!cancelled) {
          setData([]);
          setTotalItems(0);
          setError(
            err instanceof Error
              ? err.message
              : "Failed to fetch records.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadRecords();

    return () => {
      cancelled = true;
    };
  }, [currentPage, searchTerm, reloadKey]);

  const isEditableRequisition = (record?: ServicePartsRequisitionRecord) =>
    String(record?.status || "").toUpperCase() !== "CANCELLED";

  const isDeletableRequisition = (record?: ServicePartsRequisitionRecord) => {
    if (String(record?.status || "").toUpperCase() !== "REQUESTED") return false;
    const anyIssued = (record?.details || []).some(
      (d) => Number(d.quantityIssued || 0) > 0,
    );
    return !anyIssued;
  };

  async function handleDelete(record: ServicePartsRequisitionRecord) {
    if (!isDeletableRequisition(record)) {
      setError("Only REQUESTED parts requisitions with no issued stock can be deleted.");
      return;
    }
    if (deletingId !== null || !window.confirm("Delete this parts requisition? This action cannot be undone.")) {
      return;
    }

    setDeletingId(String(record.id));
    setError("");
    try {
      await deleteServicePartsRequisition(record.id);
      // A new GET is the source of truth; never hide failures or remove only locally.
      if (data.length === 1 && currentPage > 1) {
        setCurrentPage((previous) => previous - 1);
      }
      setReloadKey((previous) => previous + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete parts requisition.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between gap-6">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Parts Requisitions
          </h1>
          <p className="text-xs font-medium text-slate-500">
            Request and track parts required for service jobs.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.push("/service-crm/technician-stock")}
            className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-bold uppercase text-slate-700 transition-all hover:bg-slate-50"
          >
            Technician Stock Sub-Ledger
          </button>
          <button
            type="button"
            onClick={() => router.push("/service-crm/servicepartsrequisitions/new")}
            className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700"
          >
            <Plus size={16} strokeWidth={3} />
            Create new
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
          {error}
        </div>
      )}

      <div className="relative mb-6 max-w-lg">
        <Search
          className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
          size={18}
        />
        <input
          value={searchTerm}
          onChange={(event) => {
            setSearchTerm(event.target.value);
            setCurrentPage(1);
          }}
          placeholder="Search parts requisitions..."
          className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-12 pr-4 text-sm outline-none transition-all focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5"
        />
      </div>

      {loading ? (
        <div className="rounded-2xl border border-slate-100 bg-white px-6 py-20 text-center text-sm text-slate-400 shadow-sm">
          Loading records...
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
          onEdit={(record) =>
            router.push(
              isEditableRequisition(record)
                ? `/service-crm/servicepartsrequisitions/${record.id}`
                : `/service-crm/servicepartsrequisitions/${record.id}/view`,
            )
          }
          onView={(record) => router.push(`/service-crm/servicepartsrequisitions/${record.id}/view`)}
          onDelete={(record) => void handleDelete(record)}
          canEditRow={isEditableRequisition}
          canDeleteRow={isDeletableRequisition}
          showDeleteIcon
        />
      )}
    </div>
  );
}
