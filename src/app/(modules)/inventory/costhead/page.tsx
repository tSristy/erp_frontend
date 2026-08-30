"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Filter, Plus, Search, X } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import type { CostHeadRecord } from "@/types/inventory/cost-head";
import { deleteCostHead, fetchCostHeads } from "@/services/inventory/cost-head-service";

const columns: Column<CostHeadRecord>[] = [
  {
    header: "Code",
    key: "code",
    render: (record) => (
      <div className="flex flex-col">
        <span className="font-semibold leading-tight text-slate-900">{formatValue(record.code)}</span>
        {record.name && <span className="text-[11px] text-slate-500">{record.name}</span>}
      </div>
    ),
  },
  {
    header: "Name",
    key: "name",
    render: (record) => <span className="text-slate-500">{formatValue(record.name)}</span>,
  },
  {
    header: "Type",
    key: "type",
    render: (record) => <Badge variant={getBadgeVariant(record.type)}>{formatValue(record.type)}</Badge>,
  },
];

function getBadgeVariant(value: string | number | boolean | undefined) {
  const normalized = String(value ?? "").toLowerCase();

  if (["active", "completed", "approved", "true"].includes(normalized)) return "success" as const;
  if (["draft", "pending", "landing", "inventory"].includes(normalized)) return "warning" as const;
  if (["cancelled", "inactive", "false"].includes(normalized)) return "neutral" as const;

  return "blue" as const;
}

function formatValue(value: string | number | boolean | undefined) {
  if (typeof value === "boolean") return value ? "Active" : "Inactive";
  return String(value ?? "—");
}

export default function CostHeadPage() {
  const router = useRouter();
  const [data, setData] = useState<CostHeadRecord[]>([]);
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
      const result = await fetchCostHeads({ page: currentPage, limit: itemsPerPage, search: searchTerm });

      if (!cancelled) {
        setData(result.data);
        setTotalItems(result.total);
      }
    } catch (error) {
      console.error("Failed to fetch cost heads:", error);

      if (!cancelled) {
        setData([]);
        setTotalItems(0);
        setErrorMessage(error instanceof Error ? error.message : "Failed to fetch cost heads.");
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
      router.push("/inventory/costhead/new");
      return;
    }

    if (id === undefined || id === null) return;

    router.push(`/inventory/costhead/${id}${mode === "view" ? "?mode=view" : ""}`);
  };

  const handleDelete = async (record: CostHeadRecord) => {
    if (!record.id) return;

    if (!confirm("Are you sure you want to delete this cost head?")) return;

    try {
      setErrorMessage("");
      await deleteCostHead(record.id);
      await loadRecords();
    } catch (error) {
      console.error("Failed to delete cost head:", error);
      setErrorMessage(error instanceof Error ? error.message : "Failed to delete cost head.");
    }
  };

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Cost Head Management</h1>
          <p className="text-xs font-medium text-slate-500">Maintain landed cost and accounting cost heads.</p>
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
          placeholder="Search by code, name or type..."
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
