"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import ListToolbar, { applyListFilters, type ListFilterValues } from "@/components/ui/ListToolbar";
import { fetchProfitCenters } from "@/services/finance/profit-center-service";
import type { ProfitCenterRecord } from "@/types/finance/profit-center";

export default function ProfitCenterPage() {
  const router = useRouter();
  const [data, setData] = useState<ProfitCenterRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [listFilters, setListFilters] = useState<ListFilterValues>({});
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const itemsPerPage = 10;

  const columns: Column<ProfitCenterRecord>[] = [
    {
      header: "Code",
      key: "code",
      render: (item) => (
        <span className="font-mono text-[13px] font-semibold text-slate-700">
          {item.code}
        </span>
      ),
    },
    {
      header: "Profit Center",
      key: "name",
      render: (item) => (
        <div className="flex flex-col">
          <span className="font-semibold leading-tight text-slate-900">
            {item.name}
          </span>
          {item.shortName && (
            <span className="text-[11px] text-slate-500">{item.shortName}</span>
          )}
        </div>
      ),
    },
    {
      header: "Manager",
      key: "managerName",
      render: (item) => (
        <div className="flex flex-col">
          <span className="font-semibold leading-tight text-slate-900">
            {item.managerName || "Unassigned"}
          </span>
          {item.managerEmail && (
            <span className="text-[11px] text-slate-500">{item.managerEmail}</span>
          )}
        </div>
      ),
    },
    { header: "Type", key: "type", className: "text-slate-500" },
    { header: "Currency", key: "currencyCode", className: "text-slate-500" },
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
    let cancelled = false;

    async function loadRecords() {
      try {
        setLoading(true);
        const result = await fetchProfitCenters({
          page: currentPage,
          limit: itemsPerPage,
          search: searchTerm,
        });

        if (!cancelled) {
          setData(result.data);
          setTotalItems(result.total);
        }
      } catch (error) {
        console.error(error);
        if (!cancelled) {
          setData([]);
          setTotalItems(0);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadRecords();

    return () => {
      cancelled = true;
    };
  }, [currentPage, searchTerm]);

  const goToManage = (mode: "create" | "edit" | "view", item?: ProfitCenterRecord) => {
    if (mode === "create") {
      router.push(`/finance/profit-center/new`);
    } else if (item && item.id) {
      const modeQuery = mode === "view" ? "?mode=view" : "";
      router.push(`/finance/profit-center/${item.id}${modeQuery}`);
    }
  };

  const filteredData = applyListFilters(data, listFilters);

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Profit Center Management
          </h1>
          <p className="text-xs font-medium text-slate-500">
            Finance profit center records
          </p>
        </div>

        <button
          onClick={() => goToManage("create")}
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
        searchPlaceholder="Search by code, name, manager, or type..."
        records={data}
        filterLabels={["Type", "Manager"]}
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
          <div className="py-20 text-center text-sm text-slate-400 animate-pulse">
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
          onEdit={(item) => goToManage("edit", item)}
          onDelete={(item) => console.log("Delete", item)}
          onView={(item) => goToManage("view", item)}
        />
      )}
    </div>
  );
}
