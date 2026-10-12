"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { DataTable, type Column } from "@/components/ui/DataTable";
import ListToolbar, { applyListFilters, type ListFilterValues } from "@/components/ui/ListToolbar";
import { Badge } from "@/components/ui/Badge";
import type { FiscalYearData } from "@/types/finance/finance";
import {
  fetchFiscalYearsList,
  deleteFiscalYearById,
} from "@/services/finance/fiscal-year.service";

const columns: Column<FiscalYearData>[] = [
  {
    header: "Fiscal Year",
    key: "yearCode",
    render: (record) => (
      <div className="flex flex-col">
        <span className="font-semibold leading-tight text-slate-900">{record.yearCode}</span>
        <span className="text-[11px] text-slate-500">{record.startDate} to {record.endDate}</span>
      </div>
    ),
  },
  { header: "Periods", key: "totalPeriods", className: "font-semibold text-slate-700" },
  { header: "Active", key: "active", render: (record) => <Badge variant={record.active ? "success" : "neutral"}>{record.active ? "Active" : "Inactive"}</Badge> },
  { header: "Closed", key: "closed", render: (record) => <Badge variant={record.closed ? "warning" : "blue"}>{record.closed ? "Closed" : "Open"}</Badge> },
];

export default function FiscalyearPage() {
  const router = useRouter();
  const [data, setData] = useState<FiscalYearData[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [listFilters, setListFilters] = useState<ListFilterValues>({});
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const itemsPerPage = 10;
  const permissions = ["finance-create", "finance-edit", "finance-view", "finance-delete"];
  const canCreate = permissions.includes("finance-create");
  const canEdit = permissions.includes("finance-edit");
  const canDelete = permissions.includes("finance-delete");

  useEffect(() => {
    let cancelled = false;

    async function loadRecords() {
      try {
        setLoading(true);
        const result = await fetchFiscalYearsList({ page: currentPage, limit: itemsPerPage, search: searchTerm });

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
        if (!cancelled) setLoading(false);
      }
    }

    loadRecords();

    return () => {
      cancelled = true;
    };
  }, [currentPage, searchTerm]);

  const goToManage = (mode: "create" | "edit" | "view", item?: FiscalYearData) => {
    if (mode === "create") {
      router.push("/finance/fiscal-years/new");
      return;
    }

    if (!item) return;

    const modeQuery = mode === "view" ? "?mode=view" : "";
    router.push(`/finance/fiscal-years/${item.id}${modeQuery}`);
  };

  const handleDelete = async (record: FiscalYearData) => {
    if (!confirm(`Are you sure you want to delete fiscal year ${record.yearCode}?`)) return;
    try {
      await deleteFiscalYearById(record.id);
      setData((prev) => prev.filter((item) => item.id !== record.id));
      setTotalItems((prev) => Math.max(0, prev - 1));
    } catch (error) {
      console.error("Failed to delete fiscal year:", error);
      alert(error instanceof Error ? error.message : "Failed to delete fiscal year");
    }
  };

  const filteredData = applyListFilters(data, listFilters);

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Fiscal Year Management</h1>
          <p className="text-xs font-medium text-slate-500">Maintain fiscal years and fiscal periods.</p>
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={() => goToManage("create")}
            className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700"
          >
            <Plus size={16} strokeWidth={3} />
            Add Fiscal Year
          </button>
        )}
      </div>

      <ListToolbar
        searchValue={searchTerm}
        onSearchChange={(value) => {
          setSearchTerm(value);
          setCurrentPage(1);
        }}
        searchPlaceholder="Search by year code or date..."
        records={data}
        filterLabels={["Status", "Period"]}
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
          onEdit={canEdit ? (record) => goToManage("edit", record) : undefined}
          onDelete={canDelete ? handleDelete : undefined}
          onView={(record) => goToManage("view", record)}
        />
      )}
    </div>
  );
}
