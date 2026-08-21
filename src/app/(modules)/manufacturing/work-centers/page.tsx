"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import type { WorkCenterRecord } from "@/types/production/work-center";
import {
  deleteWorkCenter,
  fetchWorkCenters,
} from "@/services/production/work-center-service";

const columns: Column<WorkCenterRecord>[] = [
  {
    header: "Code",
    key: "code",
    render: (record) => (
      <span className="font-mono text-xs font-semibold text-slate-500">{record.code}</span>
    ),
  },
  {
    header: "Name",
    key: "name",
    render: (record) => (
      <span className="font-semibold text-slate-900">{record.name}</span>
    ),
  },
  {
    header: "Cost/Hour",
    key: "costPerHour",
    render: (record) => (
      <span className="font-medium text-slate-600">${record.costPerHour}</span>
    ),
  },
  {
    header: "Capacity/Hour",
    key: "capacityPerHour",
    render: (record) => (
      <span className="font-medium text-slate-600">{record.capacityPerHour}</span>
    ),
  },
  {
    header: "Status",
    key: "active",
    render: (record) => (
      <Badge variant={record.active ? "success" : "neutral"}>
        {record.active ? "Active" : "Inactive"}
      </Badge>
    ),
  },
];

export default function WorkCentersPage() {
  const router = useRouter();
  const [data, setData] = useState<WorkCenterRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");

  const itemsPerPage = 10;
  
  // Basic permissions
  const canCreate = true;
  const canEdit = true;
  const canDelete = true;

  const loadRecords = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMessage("");

      const result = await fetchWorkCenters();
      
      let filteredData = result.items;
      if (searchTerm) {
        filteredData = filteredData.filter(item => 
          item.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
          item.code.toLowerCase().includes(searchTerm.toLowerCase())
        );
      }

      setData(filteredData);
      setTotalItems(filteredData.length);
    } catch (error) {
      console.error("Failed to load Work Centers:", error);
      setData([]);
      setTotalItems(0);
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to load Work Centers.",
      );
    } finally {
      setLoading(false);
    }
  }, [searchTerm]);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  const goToManage = (mode: "create" | "edit" | "view", id?: string | number) => {
    if (mode === "create") {
      router.push("/manufacturing/work-centers/new");
      return;
    }
    if (!id) return;
    router.push(`/manufacturing/work-centers/${id}${mode === "view" ? "?mode=view" : ""}`);
  };

  const handleDelete = async (record: WorkCenterRecord) => {
    if (!window.confirm(`Delete Work Center ${record.name}?`)) return;

    try {
      setErrorMessage("");
      await deleteWorkCenter(record.id);
      await loadRecords();
    } catch (error) {
      console.error("Failed to delete Work Center:", error);
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to delete Work Center.",
      );
    }
  };

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Work Centers
          </h1>
          <p className="text-xs font-medium text-slate-500">
            Manage physical machines, workstations, or labor groups.
          </p>
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={() => goToManage("create")}
            className="flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2 text-xs font-bold uppercase text-white shadow-sm transition-all hover:bg-indigo-700"
          >
            <Plus size={16} strokeWidth={3} />
            Create Work Center
          </button>
        )}
      </div>

      <div className="relative mb-6">
        <Search
          className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
          size={18}
        />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search by name or code..."
          className="w-full max-w-lg rounded-xl border border-slate-200 bg-white py-2.5 pl-12 pr-4 text-sm outline-none transition-all focus:border-indigo-400"
        />
      </div>

      {errorMessage && (
        <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
          {errorMessage}
        </div>
      )}

      {loading ? (
        <div className="py-5">
          <div className="animate-pulse py-20 text-center text-sm text-slate-400">
            Loading...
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
          onView={(record) => goToManage("view", record.id)}
          onDelete={canDelete ? handleDelete : undefined}
        />
      )}
    </div>
  );
}
