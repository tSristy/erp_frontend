"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import ListToolbar, { applyListFilters, type ListFilterValues } from "@/components/ui/ListToolbar";
import { deleteTerritory, fetchTerritories } from "@/services/organizations/territory-service";
import { fetchAreas } from "@/services/organizations/area-service";
import type { TerritoryRecord } from "@/types/organizations/territory";

export default function SettingsTerritoryPage() {
  const router = useRouter();
  const [data, setData] = useState<TerritoryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [listFilters, setListFilters] = useState<ListFilterValues>({});
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");
  const [areaCodeById, setAreaCodeById] = useState<Record<string, string>>({});
  const requestSequence = useRef(0);
  const itemsPerPage = 10;

  const columns: Column<TerritoryRecord>[] = [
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
      header: "Territory",
      key: "name",
      render: (item) => <span className="font-semibold text-slate-900">{item.name || "—"}</span>,
    },
    {
      header: "Area",
      key: "areaId",
      render: (item) => (
        <span className="font-mono text-[13px] font-semibold text-slate-700">
          {item.areaId
            ? areaCodeById[String(item.areaId)] || item.areaName || "—"
            : item.areaName || "—"}
        </span>
      ),
    },
    {
      header: "Sales Type",
      key: "salesType",
      render: (item) => <span className="text-slate-700">{item.salesType || "—"}</span>,
    },
    {
      header: "Territory Manager",
      key: "territoryManagerId",
      render: (item) => (
        <span className="text-slate-600">
          {item.territoryManagerName ||
            (item.territoryManagerId ? `Employee #${item.territoryManagerId}` : "—")}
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

  const loadRecords = useCallback(async () => {
    const requestId = ++requestSequence.current;
    try {
      setLoading(true);
      setErrorMessage("");
      const result = await fetchTerritories({
        page: currentPage,
        limit: itemsPerPage,
        search: searchTerm,
      });
      if (requestId !== requestSequence.current) return;
      setData(result.data);
      setTotalItems(result.total);
    } catch (error) {
      if (requestId !== requestSequence.current) return;
      console.error("Failed to fetch territories:", error);
      setData([]);
      setTotalItems(0);
      setErrorMessage(error instanceof Error ? error.message : "Failed to fetch territories.");
    } finally {
      if (requestId === requestSequence.current) setLoading(false);
    }
  }, [currentPage, searchTerm]);

  useEffect(() => {
    let cancelled = false;

    const loadAreaCodes = async () => {
      try {
        const result = await fetchAreas({ page: 1, limit: 500 });
        if (cancelled) return;

        setAreaCodeById(
          Object.fromEntries(
            result.data
              .filter((area) => area.id !== null && area.id !== undefined && area.code)
              .map((area) => [String(area.id), area.code]),
          ),
        );
      } catch (error) {
        if (!cancelled) {
          console.error("Failed to fetch area codes for territory list:", error);
          setAreaCodeById({});
        }
      }
    };

    void loadAreaCodes();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    void loadRecords();
    return () => {
      requestSequence.current += 1;
    };
  }, [loadRecords]);

  const goToManage = (mode: "create" | "edit" | "view", id?: string | number) => {
    if (mode === "create") {
      router.push("/organizations/territory/new");
      return;
    }
    if (id === undefined || id === null || String(id).trim() === "") return;
    const encodedId = encodeURIComponent(String(id));
    router.push(`/organizations/territory/${encodedId}${mode === "view" ? "?mode=view" : ""}`);
  };

  const handleDelete = async (record: TerritoryRecord) => {
    if (record.id === "" || record.id === null || record.id === undefined) return;
    if (!confirm("Are you sure you want to delete this territory?")) return;

    try {
      setErrorMessage("");
      await deleteTerritory(record.id);
      if (data.length === 1 && currentPage > 1) {
        setCurrentPage((page) => Math.max(1, page - 1));
      } else {
        await loadRecords();
      }
    } catch (error) {
      console.error("Failed to delete territory:", error);
      setErrorMessage(error instanceof Error ? error.message : "Failed to delete territory.");
    }
  };

  const filteredData = applyListFilters(data, listFilters);

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Territory Management
          </h1>
          <p className="text-xs font-medium text-slate-500">Organization territory records</p>
        </div>
        <button
          onClick={() => goToManage("create")}
          className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700 hover:cursor-pointer"
        >
          <Plus size={16} strokeWidth={3} />
          Create new
        </button>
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
        searchPlaceholder="Search by territory code, name, or sales type..."
        records={data}
        filterLabels={["Status"]}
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
          onEdit={(record) => goToManage("edit", record.id)}
          onDelete={handleDelete}
          onView={(record) => goToManage("view", record.id)}
        />
      )}
    </div>
  );
}