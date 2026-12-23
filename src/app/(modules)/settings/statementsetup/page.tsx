"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { DataTable, type Column } from "@/components/ui/DataTable";
import ListToolbar, { applyListFilters, type ListFilterValues } from "@/components/ui/ListToolbar";
import { Badge } from "@/components/ui/Badge";
import type { StatementSetupData } from "@/types/finance/finance";
import { fetchStatementSetups, deleteStatementSetup } from "@/services/finance/finance-service";

const columns: Column<StatementSetupData>[] = [
  {
    header: "Statement Line",
    key: "particulars",
    render: (record) => (
      <div className="flex flex-col">
        <span className="font-semibold leading-tight text-slate-900">{record.particulars}</span>
        <span className="font-mono text-xs text-slate-500">Serial {record.serialNo} · Level {record.levelNo}</span>
      </div>
    ),
  },
  { header: "Report", key: "reportType", render: (record) => <Badge variant="blue">{record.reportType}</Badge> },
  { header: "Calculation", key: "calculationType", className: "text-slate-500" },
  { header: "Balance", key: "balanceType", className: "text-slate-500" },
  { header: "Visible", key: "visible", render: (record) => <Badge variant={record.visible ? "success" : "neutral"}>{record.visible ? "Visible" : "Hidden"}</Badge> },
];

export default function StatementsetupPage() {
  const router = useRouter();
  const [data, setData] = useState<StatementSetupData[]>([]);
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


  const handleDelete = async (record: StatementSetupData) => {
    if (confirm("Are you sure you want to delete this statement setup?")) {
      try {
        await deleteStatementSetup(record.id);
        // Refresh by updating a state or just reloading
        window.location.reload();
      } catch (error) {
        console.error("Failed to delete statement setup", error);
      }
    }
  };

  useEffect(() => {
    let cancelled = false;

    async function loadRecords() {
      try {
        setLoading(true);
        const result = await fetchStatementSetups({ page: 1, limit: 1000, search: searchTerm });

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
  }, [searchTerm]);

  const goToManage = (mode: "create" | "edit" | "view", item?: StatementSetupData) => {
    if (mode === "create") {
      router.push("/settings/statementsetup/new");
      return;
    }

    if (!item) return;

    const modeQuery = mode === "view" ? "?mode=view" : "";
    router.push(`/settings/statementsetup/${item.id}${modeQuery}`);
  };

  const filteredData = applyListFilters(data, listFilters);
  const filteredTotal = filteredData.length;
  const totalPages = Math.max(1, Math.ceil(filteredTotal / itemsPerPage));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const paginatedData = filteredData.slice(
    (safeCurrentPage - 1) * itemsPerPage,
    safeCurrentPage * itemsPerPage,
  );

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Statement Setup Management</h1>
          <p className="text-xs font-medium text-slate-500">Maintain report line setup and account mapping.</p>
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={() => goToManage("create")}
            className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700"
          >
            <Plus size={16} strokeWidth={3} />
            Add Statement Setup
          </button>
        )}
      </div>

      <ListToolbar
        searchValue={searchTerm}
        onSearchChange={(value) => {
          setSearchTerm(value);
          setCurrentPage(1);
        }}
        searchPlaceholder="Search by particulars, report or serial..."
        records={data}
        filterLabels={["Report Type", "Calculation"]}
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
          data={paginatedData}
          currentPage={safeCurrentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
          totalItems={filteredTotal}
          itemsPerPage={itemsPerPage}
          onEdit={canEdit ? (record) => goToManage("edit", record) : undefined}
          onDelete={canDelete ? handleDelete : undefined}
          onView={(record) => goToManage("view", record)}
        />
      )}
    </div>
  );
}
