"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import ListToolbar, { applyListFilters, type ListFilterValues } from "@/components/ui/ListToolbar";
import { DataTable, type Column } from "@/components/ui/DataTable";
import type { LetterOfCreditRecord } from "@/types/inventory/letter-of-credit";
import { deleteLetterOfCredit, fetchLetterOfCredits } from "@/services/inventory/letter-of-credit-service";

export default function LetterOfCreditPage() {
  const router = useRouter();
  const [data, setData] = useState<LetterOfCreditRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [listFilters, setListFilters] = useState<ListFilterValues>({});
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const itemsPerPage = 10;

  const columns: Column<LetterOfCreditRecord>[] = [
    { header: "LC Number", key: "lcNumber", render: (item) => <span className="font-mono text-[13px] font-semibold text-slate-700">{item.lcNumber}</span> },
    { header: "Date", key: "lcDate", className: "text-slate-500 font-semibold" },
    { header: "Value", key: "lcValue", render: (item) => <span className="text-slate-500 font-semibold">{Number(item.lcValue || 0).toLocaleString()}</span> },
    { header: "Status", key: "status", render: (item) => <Badge variant={item.status === 'OPENED' ? "success" : "neutral"}>{item.status}</Badge> }
  ];

  const loadRecords = async (cancelled = false) => {
    try {
      setLoading(true);
      const result = await fetchLetterOfCredits({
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
  };

  useEffect(() => {
    let cancelled = false;
    loadRecords(cancelled);
    return () => {
      cancelled = true;
    };
  }, [currentPage, searchTerm]);

  const goToManage = (mode: "create" | "edit" | "view", item?: any) => {
    if (mode === "create") {
      router.push(`/inventory/letter-of-credit/new`);
    } else if (item && item.id) {
      router.push(`/inventory/letter-of-credit/${item.id}?mode=${mode}`);
    }
  };

  const handleDelete = async (item: LetterOfCreditRecord) => {
    if (!item.id || !confirm(`Delete LC ${item.lcNumber || item.id}?`)) return;

    try {
      await deleteLetterOfCredit(item.id);
      await loadRecords();
    } catch (error) {
      console.error("Failed to delete letter of credit:", error);
      alert(error instanceof Error ? error.message : "Failed to delete letter of credit.");
    }
  };

  const filteredData = applyListFilters(data, listFilters);

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Letters of Credit
          </h1>
          <p className="text-xs font-medium text-slate-500">
            Manage your letters of credit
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
        searchPlaceholder="Search records..."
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
          onView={(item) => goToManage("view", item)}
          onDelete={handleDelete}
          showDeleteIcon
        />
      )}
    </div>
  );
}
