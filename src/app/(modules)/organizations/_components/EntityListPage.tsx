"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Filter, Plus, Search, X } from "lucide-react";
import type { Column } from "@/components/ui/DataTable";
import { DataTable } from "@/components/ui/DataTable";

type EntityListPageProps<T extends { id: number | string }> = {
  title: string;
  subtitle: string;
  addLabel: string;
  routeBase: string;
  searchPlaceholder: string;
  data: T[];
  columns: Column<T>[];
  matchesSearch: (item: T, query: string) => boolean;
  filters?: string[];
};

export function EntityListPage<T extends { id: number | string }>({
  title,
  subtitle,
  addLabel,
  routeBase,
  searchPlaceholder,
  data,
  columns,
  matchesSearch,
  filters = ["Active"],
}: EntityListPageProps<T>) {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const filteredData = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();

    if (!query) {
      return data;
    }

    return data.filter((item) => matchesSearch(item, query));
  }, [data, matchesSearch, searchTerm]);

  const totalPages = Math.max(1, Math.ceil(filteredData.length / itemsPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const pagedData = filteredData.slice(
    (safePage - 1) * itemsPerPage,
    safePage * itemsPerPage
  );

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            {title}
          </h1>
          <p className="text-xs font-medium text-slate-500">{subtitle}</p>
        </div>

        <button
          onClick={() => router.push(`${routeBase}/manage?mode=create`)}
          className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700"
        >
          <Plus size={16} strokeWidth={3} />
          {addLabel}
        </button>
      </div>

      <div className="relative mb-6">
        <Search
          className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
          size={18}
        />
        <input
          type="text"
          value={searchTerm}
          onChange={(event) => {
            setSearchTerm(event.target.value);
            setCurrentPage(1);
          }}
          placeholder={searchPlaceholder}
          className="w-full max-w-lg rounded-xl border border-slate-200 bg-white py-2.5 pl-12 pr-4 text-sm outline-none transition-all shadow-sm focus:border-accent-blue"
        />
      </div>

      <div className="mb-8 flex items-center gap-2">
        <button className="rounded-lg border border-slate-200 p-2 text-slate-500 transition-colors hover:bg-slate-50">
          <Filter size={18} />
        </button>
        {filters.map((filterName) => (
          <div
            key={filterName}
            className="flex items-center gap-2 rounded-full bg-accent-blue px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide text-white"
          >
            {filterName}
            <X size={14} className="cursor-pointer" />
          </div>
        ))}
        {["Status", "Type"].map((filterName) => (
          <button
            key={filterName}
            className="flex items-center gap-2 rounded-full border border-slate-200 px-4 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50"
          >
            {filterName}
            <ChevronDown size={14} />
          </button>
        ))}
      </div>

      <DataTable
        columns={columns}
        data={pagedData}
        currentPage={safePage}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
        totalItems={filteredData.length}
        itemsPerPage={itemsPerPage}
        onEdit={(item) => router.push(`${routeBase}/manage?mode=edit&id=${item.id}`)}
        onView={(item) => router.push(`${routeBase}/manage?mode=view&id=${item.id}`)}
      />
    </div>
  );
}
