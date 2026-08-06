"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import type { BillOfMaterialRecord } from "@/types/production/bill-of-material";
import {
  deleteBillOfMaterial,
  fetchBillOfMaterials,
} from "@/services/production/bill-of-material-service";

const columns: Column<BillOfMaterialRecord>[] = [
  {
    header: "BOM ID",
    key: "id",
    render: (record) => (
      <span className="font-mono text-xs font-semibold text-slate-500">#{record.id}</span>
    ),
  },
  {
    header: "Finished Good",
    key: "finishedGoodName",
    render: (record) => (
      <div className="flex flex-col">
        <span className="font-semibold leading-tight text-slate-900">
          {record.finishedGoodName || "Product name unavailable"}
        </span>
        {record.finishedGoodSku && (
          <span className="text-[11px] text-slate-500">{record.finishedGoodSku}</span>
        )}
      </div>
    ),
  },
  {
    header: "Base Qty",
    key: "baseQuantity",
    render: (record) => <span className="font-medium text-slate-600">{record.baseQuantity ?? "—"}</span>,
  },
  {
    header: "Components",
    key: "itemCount",
    render: (record) => <span className="font-medium text-slate-600">{record.itemCount ?? "—"}</span>,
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

export default function BillOfMaterialsPage() {
  const router = useRouter();
  const [data, setData] = useState<BillOfMaterialRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");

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

  const loadRecords = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMessage("");

      const result = await fetchBillOfMaterials({
        page: currentPage,
        limit: itemsPerPage,
        search: searchTerm,
      });

      setData(result.data);
      setTotalItems(result.total);
    } catch (error) {
      console.error("Failed to load Bill of Materials:", error);
      setData([]);
      setTotalItems(0);
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to load Bill of Materials.",
      );
    } finally {
      setLoading(false);
    }
  }, [currentPage, searchTerm]);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  const goToManage = (mode: "create" | "edit" | "view", id?: string | number) => {
    if (mode === "create") {
      router.push("/manufacturing/billofmaterials/new");
      return;
    }

    if (!id) return;

    router.push(
      `/manufacturing/billofmaterials/${id}${mode === "view" ? "?mode=view" : ""}`,
    );
  };

  const handleDelete = async (record: BillOfMaterialRecord) => {
    const displayName = record.finishedGoodName || `BOM #${record.id}`;
    if (!window.confirm(`Delete ${displayName}?`)) return;

    try {
      setErrorMessage("");
      await deleteBillOfMaterial(record.id);
      await loadRecords();
    } catch (error) {
      console.error("Failed to delete Bill of Material:", error);
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to delete Bill of Material.",
      );
    }
  };

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Bill of Materials
          </h1>
          <p className="text-xs font-medium text-slate-500">
            Manage finished-good recipes and their required raw materials.
          </p>
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={() => goToManage("create")}
            className="flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2 text-xs font-bold uppercase text-white shadow-sm transition-all hover:bg-indigo-700"
          >
            <Plus size={16} strokeWidth={3} />
            Create New BOM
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
          onChange={(event: React.ChangeEvent<HTMLInputElement>) => {
            setSearchTerm(event.target.value);
            setCurrentPage(1);
          }}
          placeholder="Search by BOM, product name or SKU..."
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
          onView={(record) => goToManage("view", record.id)}
          onDelete={canDelete ? handleDelete : undefined}
        />
      )}
    </div>
  );
}
