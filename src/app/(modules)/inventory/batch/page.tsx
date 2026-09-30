"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { DataTable, type Column } from "@/components/ui/DataTable";
import ListToolbar, { applyListFilters, type ListFilterValues } from "@/components/ui/ListToolbar";
import type { BatchRecord } from "@/types/inventory/batch";
import { deleteBatch, fetchBatches } from "@/services/inventory/batch-service";

const columns: Column<BatchRecord>[] = [
  {
    header: "Batch No",
    key: "batchNo",
    render: (record) => (
      <div className="flex flex-col">
        <span className="font-semibold leading-tight text-slate-900">{formatValue(record.batchNo)}</span>
      </div>
    ),
  },
  {
    header: "Product",
    key: "product",
    render: (record) => formatValue(record.product),
  },
  {
    header: "Mfg Date",
    key: "manufactureDate",
    render: (record) => formatValue(record.manufactureDate),
  },
  {
    header: "Exp Date",
    key: "expiryDate",
    render: (record) => formatValue(record.expiryDate),
  },
  {
    header: "Active",
    key: "active",
    render: (record) => formatValue(record.active),
  },
];

function formatValue(value: string | number | boolean | undefined) {
  if (typeof value === "boolean") return value ? "Active" : "Inactive";
  return String(value ?? "—");
}

export default function BatchPage() {
  const router = useRouter();
  const [data, setData] = useState<BatchRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [listFilters, setListFilters] = useState<ListFilterValues>({});
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");

  const itemsPerPage = 10;
  const permissions = ["inventory-create", "inventory-edit", "inventory-view", "inventory-delete"];
  const canCreate = permissions.includes("inventory-create");
  const canEdit = permissions.includes("inventory-edit");
  const canDelete = permissions.includes("inventory-delete");

  const loadRecords = useCallback(async (cancelled = false) => {
    try {
      setLoading(true);
      setErrorMessage("");
      const result = await fetchBatches({ page: currentPage, limit: itemsPerPage, search: searchTerm });

      if (!cancelled) {
        setData(result.data);
        setTotalItems(result.total);
      }
    } catch (error) {
      console.error("Failed to fetch batches:", error);

      if (!cancelled) {
        setData([]);
        setTotalItems(0);
        setErrorMessage(error instanceof Error ? error.message : "Failed to fetch batches.");
      }
    } finally {
      if (!cancelled) setLoading(false);
    }
  }, [currentPage, searchTerm]);

  useEffect(() => {
    let cancelled = false;
    loadRecords(cancelled);

    return () => {
      cancelled = true;
    };
  }, [loadRecords]);

  const goToManage = (mode: "create" | "edit" | "view", id?: string | number) => {
    if (mode === "create") {
      router.push("/inventory/batch/new");
      return;
    }

    if (id === undefined || id === null) return;

    router.push(`/inventory/batch/${id}${mode === "view" ? "?mode=view" : ""}`);
  };

  const handleDelete = async (record: BatchRecord) => {
    if (!record.id) return;

    if (!confirm("Are you sure you want to delete this batch?")) return;

    try {
      setErrorMessage("");
      await deleteBatch(record.id);
      await loadRecords();
    } catch (error) {
      console.error("Failed to delete batch:", error);
      setErrorMessage(error instanceof Error ? error.message : "Failed to delete batch.");
    }
  };

  const filteredData = applyListFilters(data, listFilters);

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Batch Management</h1>
          <p className="text-xs font-medium text-slate-500">Maintain product batch master data.</p>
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

      <ListToolbar
        searchValue={searchTerm}
        onSearchChange={(value) => {
          setSearchTerm(value);
          setCurrentPage(1);
        }}
        searchPlaceholder="Search by batch number or product..."
        records={data}
        filterLabels={["Status", "Product"]}
        filterValues={listFilters}
        onFilterChange={(values) => {
          setListFilters(values);
          setCurrentPage(1);
        }}
      />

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
          data={filteredData}
          currentPage={currentPage}
          totalPages={Math.max(1, Math.ceil(totalItems / itemsPerPage))}
          onPageChange={setCurrentPage}
          totalItems={totalItems}
          itemsPerPage={itemsPerPage}
          onEdit={canEdit ? (record) => goToManage("edit", record.id) : undefined}
          onDelete={canDelete ? handleDelete : undefined}
          onView={(record) => goToManage("view", record.id)}
        />
      )}
    </div>
  );
}
