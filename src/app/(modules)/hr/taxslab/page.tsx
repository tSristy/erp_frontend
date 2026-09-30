"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import ListToolbar, { applyListFilters, type ListFilterValues } from "@/components/ui/ListToolbar";
import type { TaxSlabData } from "@/types/hr/tax-slab";
import { deleteTaxSlab, fetchTaxSlabs } from "@/services/hr/tax-slab-service";

export default function TaxSlabPage() {
  const router = useRouter();
  const [data, setData] = useState<TaxSlabData[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [listFilters, setListFilters] = useState<ListFilterValues>({});
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");
  const requestSequence = useRef(0);
  const itemsPerPage = 10;

  const columns: Column<TaxSlabData>[] = [
    { header: "From Amount", key: "fromAmount", className: "font-mono text-xs text-slate-500" },
    { header: "To Amount", key: "toAmount", className: "font-mono text-xs text-slate-500" },
    { header: "Percentage", key: "percentage", render: (record) => <Badge variant="blue">{record.percentage}%</Badge> },
  ];

  const loadRecords = useCallback(async () => {
    const requestId = ++requestSequence.current;
    try {
      setLoading(true);
      setErrorMessage("");
      const result = await fetchTaxSlabs({ page: currentPage, limit: itemsPerPage, search: searchTerm });
      if (requestId !== requestSequence.current) return;
      setData(result.data);
      setTotalItems(result.total);
    } catch (error) {
      if (requestId !== requestSequence.current) return;
      setData([]);
      setTotalItems(0);
      setErrorMessage(error instanceof Error ? error.message : "Failed to fetch tax slabs.");
    } finally {
      if (requestId === requestSequence.current) setLoading(false);
    }
  }, [currentPage, searchTerm]);

  useEffect(() => {
    const timer = setTimeout(() => void loadRecords(), 400);
    return () => {
      clearTimeout(timer);
      requestSequence.current += 1;
    };
  }, [loadRecords]);

  const goToManage = (mode: "create" | "edit" | "view", id?: string | number) => {
    if (mode === "create") {
      router.push("/hr/taxslab/new");
      return;
    }
    if (id === undefined || id === null) return;
    router.push(`/hr/taxslab/${encodeURIComponent(String(id))}${mode === "view" ? "?mode=view" : ""}`);
  };

  const handleDelete = async (record: TaxSlabData) => {
    if (!confirm("Delete this tax slab?")) return;
    try {
      await deleteTaxSlab(record.id);
      if (data.length === 1 && currentPage > 1) setCurrentPage((page) => page - 1);
      else await loadRecords();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Failed to delete tax slab.");
    }
  };

  const filteredData = applyListFilters(data, listFilters);

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Tax Slab Management</h1>
          <p className="text-xs font-medium text-slate-500">Maintain payroll tax slab range and percentage setup.</p>
        </div>
        <button type="button" onClick={() => goToManage("create")} className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700 hover:cursor-pointer"
        >
          <Plus size={16} strokeWidth={3} />
          Create new
        </button>
      </div>
      {errorMessage && <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">{errorMessage}</div>}
      <ListToolbar
        searchValue={searchTerm}
        onSearchChange={(value) => {
          setSearchTerm(value);
          setCurrentPage(1);
        }}
        searchPlaceholder="Search by amount range or percentage..."
        records={data}
        filterLabels={["Range"]}
        filterValues={listFilters}
        onFilterChange={(values) => {
          setListFilters(values);
          setCurrentPage(1);
        }}
      />
      {loading ? <div className="py-20 text-center text-sm text-slate-400">Synchronizing with server...</div> : <DataTable columns={columns} data={filteredData} currentPage={currentPage} totalPages={Math.max(1, Math.ceil(totalItems / itemsPerPage))} onPageChange={setCurrentPage} totalItems={totalItems} itemsPerPage={itemsPerPage} onEdit={(record) => goToManage("edit", record.id)} onDelete={handleDelete} onView={(record) => goToManage("view", record.id)} />}
    </div>
  );
}
