"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { DataTable, type Column } from "@/components/ui/DataTable";
import ListToolbar, { applyListFilters, type ListFilterValues } from "@/components/ui/ListToolbar";
import type { TaxRecord } from "@/types/inventory/tax";
import { deleteTax, fetchTaxes } from "@/services/inventory/tax-service";

const columns: Column<TaxRecord>[] = [
  {
    header: "Code",
    key: "code",
    render: (record) => <span className="font-mono text-xs text-slate-600">{formatValue(record.code)}</span>,
  },
  {
    header: "Name",
    key: "name",
    render: (record) => <span className="font-semibold text-slate-900">{formatValue(record.name)}</span>,
  },
  {
    header: "Type",
    key: "taxType",
    render: (record) => {
      const type = record.taxType || "VAT";
      const badgeColors: Record<string, string> = {
        VAT: "bg-blue-50 text-blue-700 border-blue-200",
        VDS: "bg-purple-50 text-purple-700 border-purple-200",
        TDS: "bg-amber-50 text-amber-700 border-amber-200",
        TCS: "bg-emerald-50 text-emerald-700 border-emerald-200",
      };
      return (
        <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-bold border ${badgeColors[type] || "bg-slate-50 text-slate-700 border-slate-200"}`}>
          {type}
        </span>
      );
    },
  },
  {
    header: "Rate (%)",
    key: "rate",
    render: (record) => <span className="font-semibold text-slate-800">{formatValue(record.rate)}%</span>,
  },
  {
    header: "Valid From",
    key: "validFrom",
    render: (record) => <span className="text-xs text-slate-600">{formatValue(record.validFrom)}</span>,
  },
  {
    header: "Valid To",
    key: "validTo",
    render: (record) => <span className="text-xs text-slate-600">{formatValue(record.validTo || "Open")}</span>,
  },
  {
    header: "SRO / Ref",
    key: "sroReference",
    render: (record) => <span className="text-xs text-slate-500">{formatValue(record.sroReference)}</span>,
  },
];

function formatValue(value: string | number | boolean | undefined) {
  if (typeof value === "boolean") return value ? "Active" : "Inactive";
  return String(value ?? "—");
}

export default function TaxPage() {
  const router = useRouter();
  const [data, setData] = useState<TaxRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [listFilters, setListFilters] = useState<ListFilterValues>({});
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
      const result = await fetchTaxes({ page: currentPage, limit: itemsPerPage, search: searchTerm });

      if (!cancelled) {
        setData(result.data);
        setTotalItems(result.total);
      }
    } catch (error) {
      console.error("Failed to fetch taxes:", error);

      if (!cancelled) {
        setData([]);
        setTotalItems(0);
        setErrorMessage(error instanceof Error ? error.message : "Failed to fetch taxes.");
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
      router.push("/inventory/tax/new");
      return;
    }

    if (id === undefined || id === null) return;

    router.push(`/inventory/tax/${id}${mode === "view" ? "?mode=view" : ""}`);
  };

  const handleDelete = async (record: TaxRecord) => {
    if (!record.id) return;

    if (!confirm("Are you sure you want to delete this tax?")) return;

    try {
      setErrorMessage("");
      await deleteTax(record.id);
      await loadRecords();
    } catch (error) {
      console.error("Failed to delete tax:", error);
      setErrorMessage(error instanceof Error ? error.message : "Failed to delete tax.");
    }
  };

  const filteredData = applyListFilters(data, listFilters);

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Tax Management</h1>
          <p className="text-xs font-medium text-slate-500">Configure inventory tax names and rates.</p>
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

      <ListToolbar
        searchValue={searchTerm}
        onSearchChange={(value) => {
          setSearchTerm(value);
          setCurrentPage(1);
        }}
        searchPlaceholder="Search by tax name..."
        records={data}
        filterLabels={["Status", "Rate"]}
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
          onEdit={canEdit ? (record) => goToManage("edit", record.id) : undefined}
          onDelete={canDelete ? handleDelete : undefined}
          onView={(record) => goToManage("view", record.id)}
        />
      )}
    </div>
  );
}
