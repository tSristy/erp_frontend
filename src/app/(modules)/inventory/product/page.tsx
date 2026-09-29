"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Filter, Plus, Search, X } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import type { ProductRecord } from "@/types/inventory/product";
import { deleteProduct, fetchProducts } from "@/services/inventory/product-service";

const columns: Column<ProductRecord>[] = [
  {
    header: "SKU",
    key: "sku",
    render: (record) => (
      <div className="flex flex-col">
        <span className="font-semibold leading-tight text-slate-900">{formatValue(record.sku)}</span>
        {record.name && <span className="text-[11px] text-slate-500">{record.name}</span>}
      </div>
    ),
  },
  {
    header: "Type",
    key: "productType",
    render: (record) => <Badge variant="blue">{formatValue(record.productType)}</Badge>,
  },
  {
    header: "Category",
    key: "category",
    render: (record) => <span className="text-slate-500">{formatValue(record.category)}</span>,
  },
  {
    header: "Base UOM",
    key: "baseUom",
    render: (record) => <span className="text-slate-500">{formatValue(record.baseUom)}</span>,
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

function formatValue(value: string | number | boolean | undefined | null) {
  if (typeof value === "boolean") return value ? "Yes" : "No";
  return String(value ?? "—");
}

export default function ProductPage() {
  const router = useRouter();
  const [data, setData] = useState<ProductRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");
  const requestIdRef = useRef(0);

  const itemsPerPage = 10;
  const searchDebounceMs = 350;
  const permissions = ["inventory-create", "inventory-edit", "inventory-view", "inventory-delete"];
  const canCreate = permissions.includes("inventory-create");
  const canEdit = permissions.includes("inventory-edit");
  const canDelete = permissions.includes("inventory-delete");

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setDebouncedSearchTerm(searchTerm.trim());
      setCurrentPage(1);
    }, searchDebounceMs);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [searchTerm]);

  const loadRecords = useCallback(async () => {
    const requestId = ++requestIdRef.current;

    try {
      setLoading(true);
      setErrorMessage("");

      const result = await fetchProducts({
        page: currentPage,
        limit: itemsPerPage,
        search: debouncedSearchTerm,
      });

      if (requestId !== requestIdRef.current) {
        return;
      }

      setData(result.data);
      setTotalItems(result.total);
    } catch (error) {
      if (requestId !== requestIdRef.current) {
        return;
      }

      console.error("Failed to load products:", error);
      setData([]);
      setTotalItems(0);
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Failed to load products.",
      );
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [currentPage, debouncedSearchTerm]);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  const goToManage = (mode: "create" | "edit" | "view", id?: string | number) => {
    if (mode === "create") {
      router.push("/inventory/product/new");
      return;
    }
    if (!id) return;
    router.push(`/inventory/product/${id}${mode === "view" ? "?mode=view" : ""}`);
  };

  const handleDelete = async (record: ProductRecord) => {
    if (!window.confirm(`Delete product ${record.name || record.sku}?`)) return;

    try {
      await deleteProduct(record.id);
      await loadRecords();
    } catch (error) {
      console.error("Failed to delete product:", error);
      setErrorMessage(error instanceof Error ? error.message : "Failed to delete product.");
    }
  };

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Product Management</h1>
          <p className="text-xs font-medium text-slate-500">Maintain product master data, pricing, inventory and supplier setup.</p>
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

      <div className="relative mb-6">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
        <input
          type="text"
          value={searchTerm}
          onChange={(event) => {
            setSearchTerm(event.target.value);
          }}
          placeholder="Search by SKU, name or type..."
          className="w-full max-w-lg rounded-xl border border-slate-200 bg-white py-2.5 pl-12 pr-4 text-sm shadow-sm outline-none transition-all focus:border-accent-blue"
        />
      </div>

      <div className="mb-8 flex items-center gap-2">
        <button className="rounded-lg border border-slate-200 p-2 text-slate-500 transition-colors hover:bg-slate-50">
          <Filter size={18} />
        </button>
        <div className="flex items-center gap-2 rounded-full bg-accent-blue px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-white">
          Active <X size={14} className="cursor-pointer" />
        </div>
        {["Status", "Category"].map((filter) => (
          <button
            key={filter}
            className="flex items-center gap-2 rounded-full border border-slate-200 px-4 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50"
          >
            {filter} <ChevronDown size={14} />
          </button>
        ))}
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
          onDelete={canDelete ? handleDelete : undefined}
          onView={(record) => goToManage("view", record.id)}
        />
      )}
    </div>
  );
}
