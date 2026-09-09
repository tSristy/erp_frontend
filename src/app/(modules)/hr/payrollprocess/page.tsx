"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Filter, Plus, Search, X } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import type { PayrollProcessData } from "@/types/hr/payroll-process";
import {
  deletePayrollProcess,
  fetchPayrollProcesses,
} from "@/services/hr/payroll-process-service";

const columns: Column<PayrollProcessData>[] = [
  {
    header: "Process Date",
    key: "processDate",
    className: "font-mono text-xs text-slate-500",
  },
  {
    header: "Month",
    key: "processMonth",
    render: (record) => (
      <span className="font-mono text-xs text-slate-500">
        {record.processMonth || "—"}/{record.processYear || "—"}
      </span>
    ),
  },
  {
    header: "Earning",
    key: "totalEarning",
    className: "font-mono text-xs text-slate-500",
  },
  {
    header: "Deduction",
    key: "totalDeduction",
    className: "font-mono text-xs text-slate-500",
  },
  {
    header: "Net Payment",
    key: "netPayment",
    className: "font-mono text-xs font-semibold text-slate-700",
  },
  {
    header: "Status",
    key: "status",
    render: (record) => (
      <Badge
        variant={
          record.status === "Paid" || record.status === "Approved"
            ? "success"
            : record.status === "Draft"
              ? "warning"
              : "blue"
        }
      >
        {record.status || "—"}
      </Badge>
    ),
  },
];

export default function PayrollProcessPage() {
  const router = useRouter();

  const [data, setData] = useState<PayrollProcessData[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");

  const requestSequence = useRef(0);
  const itemsPerPage = 10;

  const loadRecords = useCallback(async () => {
    const requestId = ++requestSequence.current;

    try {
      setLoading(true);
      setErrorMessage("");

      const result = await fetchPayrollProcesses({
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
          : "Failed to fetch payroll processes."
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
      router.push("/hr/payrollprocess/new");
      return;
    }

    if (id === undefined || id === null) return;

    router.push(
      `/hr/payrollprocess/${encodeURIComponent(String(id))}${
        mode === "view" ? "?mode=view" : ""
      }`
    );
  };

  const handleDelete = async (record: PayrollProcessData) => {
    if (!confirm("Delete this payroll process?")) return;

    try {
      setErrorMessage("");
      await deletePayrollProcess(record.id);

      if (data.length === 1 && currentPage > 1)
        setCurrentPage((page) => page - 1);
      else await loadRecords();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Failed to delete payroll process."
      );
    }
  };

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Payroll Process Management
          </h1>

          <p className="text-xs font-medium text-slate-500">
            Maintain monthly payroll process summary and payment status.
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
          placeholder="Search payroll process..."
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

        <button className="flex items-center gap-2 rounded-full border border-slate-200 px-4 py-1.5 text-xs text-slate-600">
          Status <ChevronDown size={14} />
        </button>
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