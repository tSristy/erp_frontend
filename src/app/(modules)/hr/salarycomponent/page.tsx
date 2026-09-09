"use client";

import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Filter, Plus, Search, X } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import type { SalaryComponentData } from "@/types/hr/salary-component";
import {
  deleteSalaryComponent,
  fetchSalaryComponents,
} from "@/services/hr/salary-component-service";

export default function SalaryComponentPage() {
  const router = useRouter();
  const [data, setData] = useState<SalaryComponentData[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");
  const requestSequence = useRef(0);
  const itemsPerPage = 10;

  const columns: Column<SalaryComponentData>[] = [
    {
      header: "Component",
      key: "name",
      render: (record) => (
        <div className="flex flex-col">
          <span className="font-semibold leading-tight text-slate-900">
            {record.name || "—"}
          </span>
          <span className="text-[11px] text-slate-500">
            {record.description || "No description"}
          </span>
        </div>
      ),
    },
    {
      header: "Type",
      key: "type",
      render: (record) => (
        <Badge
          variant={record.type === "Earning" ? "success" : "warning"}
        >
          {record.type || "—"}
        </Badge>
      ),
    },
    {
      header: "Method",
      key: "calculationMethod",
      render: (record) => (
        <Badge variant="blue">
          {record.calculationMethod || "—"}
        </Badge>
      ),
    },
    {
      header: "Amount",
      key: "amount",
      className: "font-mono text-xs text-slate-500",
    },
  ];

  const loadRecords = useCallback(async () => {
    const requestId = ++requestSequence.current;

    try {
      setLoading(true);
      setErrorMessage("");

      const result = await fetchSalaryComponents({
        page: currentPage,
        limit: itemsPerPage,
        search: searchTerm,
      });

      if (requestId !== requestSequence.current) return;

      setData(result.data);
      setTotalItems(result.total);
    } catch (error) {
      if (requestId !== requestSequence.current) return;

      setData([]);
      setTotalItems(0);
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Failed to fetch salary components."
      );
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

  const goToManage = (
    mode: "create" | "edit" | "view",
    id?: string | number
  ) => {
    if (mode === "create") {
      router.push("/hr/salarycomponent/new");
      return;
    }

    if (id === undefined || id === null) return;

    router.push(
      `/hr/salarycomponent/${encodeURIComponent(String(id))}${
        mode === "view" ? "?mode=view" : ""
      }`
    );
  };

  const handleDelete = async (record: SalaryComponentData) => {
    if (!confirm(`Delete salary component "${record.name}"?`)) return;

    try {
      await deleteSalaryComponent(record.id);

      if (data.length === 1 && currentPage > 1)
        setCurrentPage((page) => page - 1);
      else await loadRecords();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Failed to delete salary component."
      );
    }
  };

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Salary Component Management
          </h1>
          <p className="text-xs font-medium text-slate-500">
            Maintain earning and deduction components for payroll.
          </p>
        </div>

        <button
          type="button"
          onClick={() => goToManage("create")}
          className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700 hover:cursor-pointer"
                                >
                                  <Plus size={16} strokeWidth={3} />
                                  Create new
        </button>
      </div>

      {errorMessage && (
        <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
          {errorMessage}
        </div>
      )}

      <div className="relative mb-6">
        <Search
          className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
          size={18}
        />

        <input
          value={searchTerm}
          onChange={(event) => {
            setSearchTerm(event.target.value);
            setCurrentPage(1);
          }}
          placeholder="Search by name, type or method..."
          className="w-full max-w-lg rounded-xl border border-slate-200 bg-white py-2.5 pl-12 pr-4 text-sm shadow-sm outline-none focus:border-accent-blue"
        />
      </div>

      <div className="mb-8 flex items-center gap-2">
        <button className="rounded-lg border border-slate-200 p-2 text-slate-500">
          <Filter size={18} />
        </button>

        <div className="flex items-center gap-2 rounded-full bg-accent-blue px-3 py-1.5 text-xs font-bold uppercase text-white">
          API Connected <X size={14} />
        </div>

        {["Type", "Method"].map((item) => (
          <button
            key={item}
            className="flex items-center gap-2 rounded-full border border-slate-200 px-4 py-1.5 text-xs text-slate-600"
          >
            {item}
            <ChevronDown size={14} />
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-20 text-center text-sm text-slate-400">
          Synchronizing with server...
        </div>
      ) : (
        <DataTable
          columns={columns}
          data={data}
          currentPage={currentPage}
          totalPages={Math.max(
            1,
            Math.ceil(totalItems / itemsPerPage)
          )}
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