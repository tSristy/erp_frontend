"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Filter, Plus, Search, X } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { fetchCostCenters } from "@/services/finance/cost-center-service";
import type { CostCenterRecord } from "@/types/finance/cost-center";

export default function CostCenterPage() {
  const router = useRouter();
  const [data, setData] = useState<CostCenterRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const itemsPerPage = 10;

  const columns: Column<CostCenterRecord>[] = [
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
      header: "Cost Center",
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
    { header: "Type", key: "type", className: "text-slate-500" },
    { header: "Category", key: "category", className: "text-slate-500" },
    {
      header: "Budget",
      key: "monthlyBudget",
      render: (item) => (
        <span className="text-slate-500">
          {item.budgetControlled ? (item.monthlyBudget ? `$${item.monthlyBudget}` : "Controlled") : "Not Controlled"}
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
    let cancelled = false;

    async function loadRecords() {
      try {
        setLoading(true);
        const result = await fetchCostCenters({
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

  const goToManage = (mode: "create" | "edit" | "view", item?: any) => {
    if (mode === "create") {
      router.push(`/finance/cost-center/new`);
    } else if (item && item.id) {
      const modeQuery = mode === "view" ? "?mode=view" : "";
      router.push(`/finance/cost-center/${item.id}${modeQuery}`);
    }
  };

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Cost Center Management
          </h1>
          <p className="text-xs font-medium text-slate-500">
            Finance cost center records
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
          placeholder="Search by code, name, or type..."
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
        {["Type", "Category"].map((filter) => (
          <button
            key={filter}
            className="flex items-center gap-2 rounded-full border border-slate-200 px-4 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50"
          >
            {filter} <ChevronDown size={14} />
          </button>
        ))}
      </div>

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
          data={data}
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
