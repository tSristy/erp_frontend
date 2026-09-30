"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import ListToolbar, { applyListFilters, type ListFilterValues } from "@/components/ui/ListToolbar";
import { deleteWarehouse, fetchWarehouses } from "@/services/organizations/warehouse-service";
import type { WarehouseRecord } from "@/types/organizations/warehouse";

export default function OrganizationWarehousePage() {
  const router = useRouter();
  const [data, setData] = useState<WarehouseRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [listFilters, setListFilters] = useState<ListFilterValues>({});
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");
  const requestIdRef = useRef(0);

  const itemsPerPage = 10;
  const searchDebounceMs = 350;

  const columns: Column<WarehouseRecord>[] = [
    {
      header: "Code",
      key: "code",
      render: (item) => (
        <span className="font-mono text-[13px] font-semibold text-slate-700">
          {item.code || "—"}
        </span>
      ),
    },
    {
      header: "Warehouse",
      key: "name",
      render: (item) => (
        <div className="flex flex-col">
          <span className="font-semibold leading-tight text-slate-900">
            {item.name || "—"}
          </span>
          <span className="text-[11px] text-slate-500">{item.branch || item.city || "—"}</span>
        </div>
      ),
    },
    { header: "Display Order", key: "displayOrder", className: "text-slate-500" },
    {
      header: "Type",
      key: "type",
      render: (item) => (
        <span className="text-slate-500">
          {item.type || "—"} {item.warehouseCategory ? `| ${item.warehouseCategory}` : ""}
        </span>
      ),
    },
    {
      header: "Status",
      key: "active",
      render: (item) => (
        <Badge variant={item.active ? "success" : "neutral"}>
          {item.active ? "Active" : "Inactive"}
        </Badge>
      ),
    },
  ];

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

      const result = await fetchWarehouses({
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

      console.error("Failed to load warehouses:", error);
      setData([]);
      setTotalItems(0);
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Failed to load warehouses.",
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

  const goToNew = () => {
    router.push("/organizations/warehouse/new");
  };

  const goToEdit = (item: WarehouseRecord) => {
    router.push(`/organizations/warehouse/${item.id}`);
  };

  const goToView = (item: WarehouseRecord) => {
    router.push(`/organizations/warehouse/${item.id}?mode=view`);
  };

  const handleDelete = async (item: WarehouseRecord) => {
    if (!window.confirm(`Delete warehouse ${item.name || item.code}?`)) return;

    try {
      await deleteWarehouse(item.id);
      await loadRecords();
    } catch (error) {
      console.error("Failed to delete warehouse:", error);
      setErrorMessage(error instanceof Error ? error.message : "Failed to delete warehouse.");
    }
  };

  const filteredData = applyListFilters(data, listFilters);

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Warehouse Management
          </h1>
          <p className="text-xs font-medium text-slate-500">
            Warehouse records and inventory controls
          </p>
        </div>

        <button
          onClick={goToNew}
          className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700 hover:cursor-pointer"
        >
          <Plus size={16} strokeWidth={3} />
          Create new
        </button>
      </div>

      <ListToolbar
        searchValue={searchTerm}
        onSearchChange={(value) => {
          setSearchTerm(value);
          setCurrentPage(1);
        }}
        searchPlaceholder="Search by code, name, branch, or type..."
        records={data}
        filterLabels={["Branch", "Type"]}
        filterValues={listFilters}
        onFilterChange={(values) => {
          setListFilters(values);
          setCurrentPage(1);
        }}
      />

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
          data={filteredData}
          currentPage={currentPage}
          totalPages={Math.max(1, Math.ceil(totalItems / itemsPerPage))}
          onPageChange={setCurrentPage}
          totalItems={totalItems}
          itemsPerPage={itemsPerPage}
          onEdit={goToEdit}
          onDelete={handleDelete}
          onView={goToView}
        />
      )}
    </div>
  );
}
