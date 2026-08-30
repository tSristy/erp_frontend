"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Filter, Plus, Search, X } from "lucide-react";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Badge } from "@/components/ui/Badge";
import type { UnitOfMeasureRecord } from "@/types/inventory/unit-of-measure";
import { deleteUnitOfMeasure, fetchUnitOfMeasures } from "@/services/inventory/unit-of-measure-service";

const columns: Column<UnitOfMeasureRecord>[] = [
  {
    header: "Code",
    key: "code",
    render: (record) => <span className="font-semibold text-slate-900">{formatValue(record.code)}</span>,
  },
  {
    header: "Name",
    key: "name",
    render: (record) => <span>{formatValue(record.name)}</span>,
  },
  {
    header: "Status",
    key: "active",
    render: (record) => <Badge variant={record.active ? "success" : "neutral"}>{record.active ? "Active" : "Inactive"}</Badge>,
  },
];

function formatValue(value: string | number | boolean | undefined) {
  if (typeof value === "boolean") return value ? "Active" : "Inactive";
  return String(value ?? "—");
}

export default function UnitOfMeasurePage() {
  const router = useRouter();
  const [data, setData] = useState<UnitOfMeasureRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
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
      const result = await fetchUnitOfMeasures({ page: currentPage, limit: itemsPerPage, search: searchTerm });

      if (!cancelled) {
        setData(result.data);
        setTotalItems(result.total);
      }
    } catch (error) {
      console.error("Failed to fetch unit of measures:", error);

      if (!cancelled) {
        setData([]);
        setTotalItems(0);
        setErrorMessage(error instanceof Error ? error.message : "Failed to fetch unit of measures.");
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
      router.push("/inventory/unitofmeasure/new");
      return;
    }

    if (id === undefined || id === null) return;

    router.push(`/inventory/unitofmeasure/${id}${mode === "view" ? "?mode=view" : ""}`);
  };

  const handleDelete = async (record: UnitOfMeasureRecord) => {
    if (!record.id) return;

    if (!confirm("Are you sure you want to delete this unit of measure?")) return;

    try {
      setErrorMessage("");
      await deleteUnitOfMeasure(record.id);
      await loadRecords();
    } catch (error) {
      console.error("Failed to delete unit of measure:", error);
      setErrorMessage(error instanceof Error ? error.message : "Failed to delete unit of measure.");
    }
  };

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Unit of Measure Management</h1>
          <p className="text-xs font-medium text-slate-500">Maintain measurement units used across inventory transactions.</p>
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
          placeholder="Search by code or unit name..."
          className="w-full max-w-lg rounded-xl border border-slate-200 bg-white py-2.5 pl-12 pr-4 text-sm shadow-sm outline-none transition-all focus:border-accent-blue"
        />
      </div>

      <div className="mb-8 flex items-center gap-2">
        <button className="rounded-lg border border-slate-200 p-2 text-slate-500 transition-colors hover:bg-slate-50">
          <Filter size={18} />
        </button>
        <div className="flex items-center gap-2 rounded-full bg-accent-blue px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide text-white">
          Active <X size={14} className="cursor-pointer" />
        </div>
        {["Status", "Type"].map((filter) => (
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
          onEdit={canEdit ? (record) => goToManage("edit", record.id) : undefined}
          onDelete={canDelete ? handleDelete : undefined}
          onView={(record) => goToManage("view", record.id)}
        />
      )}
    </div>
  );
}
