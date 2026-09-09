"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Filter, Plus, Search, X } from "lucide-react";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Badge } from "@/components/ui/Badge";
import type { EmployeeConfirmationData } from "@/types/hr/employee-confirmation";
import type { HrSelectOption } from "@/types/hr/hr";
import { fetchEmployeeOptions } from "@/services/hr/employee-service";
import {
  deleteEmployeeConfirmation,
  fetchEmployeeConfirmations,
} from "@/services/hr/employee-confirmation-service";

export default function EmployeeConfirmationPage() {
  const router = useRouter();

  const [data, setData] = useState<EmployeeConfirmationData[]>([]),
    [employees, setEmployees] = useState<HrSelectOption[]>([]);

  const [loading, setLoading] = useState(true),
    [searchTerm, setSearchTerm] = useState(""),
    [currentPage, setCurrentPage] = useState(1),
    [totalItems, setTotalItems] = useState(0),
    [errorMessage, setErrorMessage] = useState("");

  const seq = useRef(0),
    itemsPerPage = 10;

  const labels = useMemo(
    () =>
      Object.fromEntries(employees.map(o => [o.value, o.label])) as Record<
        string,
        string
      >,
    [employees]
  );

  const columns: Column<EmployeeConfirmationData>[] = [
    {
      header: "Employee",
      key: "employee",
      render: r => (
        <span className="font-semibold text-slate-900">
          {r.employee ||
            (r.employeeId ? labels[String(r.employeeId)] : "") ||
            (r.employeeId ? `Employee #${r.employeeId}` : "—")}
        </span>
      ),
    },
    {
      header: "Confirmation Date",
      key: "confirmationDate",
      className: "font-mono text-xs text-slate-500",
    },
    {
      header: "Status",
      key: "status",
      render: r => (
        <Badge
          variant={
            r.status === "Confirmed"
              ? "success"
              : r.status === "Rejected"
                ? "error"
                : "warning"
          }
        >
          {r.status || "—"}
        </Badge>
      ),
    },
    {
      header: "Remarks",
      key: "remarks",
      className: "text-slate-500",
    },
  ];

  const load = useCallback(async () => {
    const id = ++seq.current;

    try {
      setLoading(true);
      setErrorMessage("");

      const [a, e] = await Promise.allSettled([
        fetchEmployeeConfirmations({
          page: currentPage,
          limit: itemsPerPage,
          search: searchTerm,
        }),
        fetchEmployeeOptions(),
      ]);

      if (id !== seq.current) return;
      if (a.status === "rejected") throw a.reason;

      setData(a.value.data);
      setTotalItems(a.value.total);
      setEmployees(e.status === "fulfilled" ? e.value : []);
    } catch (e) {
      if (id !== seq.current) return;

      setData([]);
      setTotalItems(0);
      setErrorMessage(
        e instanceof Error
          ? e.message
          : "Failed to fetch employee confirmations."
      );
    } finally {
      if (id === seq.current) setLoading(false);
    }
  }, [currentPage, searchTerm]);

  useEffect(() => {
    const t = setTimeout(() => void load(), 400);

    return () => {
      clearTimeout(t);
      seq.current += 1;
    };
  }, [load]);

  const go = (
    mode: "create" | "edit" | "view",
    id?: string | number
  ) => {
    if (mode === "create") {
      router.push("/hr/employeeconfirmation/new");
      return;
    }

    if (id == null) return;

    router.push(
      `/hr/employeeconfirmation/${encodeURIComponent(String(id))}${
        mode === "view" ? "?mode=view" : ""
      }`
    );
  };

  const del = async (r: EmployeeConfirmationData) => {
    if (!confirm("Delete this employee confirmation record?")) return;

    try {
      await deleteEmployeeConfirmation(r.id);

      if (data.length === 1 && currentPage > 1) {
        setCurrentPage(p => p - 1);
      } else {
        await load();
      }
    } catch (e) {
      setErrorMessage(
        e instanceof Error
          ? e.message
          : "Failed to delete employee confirmation."
      );
    }
  };

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">
            Employee Confirmation Management
          </h1>

          <p className="text-xs font-medium text-slate-500">
            Maintain employee probation confirmation records.
          </p>
        </div>

        <button
          onClick={() => go("create")}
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

      <SearchBar
        value={searchTerm}
        onChange={v => {
          setSearchTerm(v);
          setCurrentPage(1);
        }}
        placeholder="Search confirmations..."
      />

      <FilterBar />

      {loading ? (
        <Loading />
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
          onEdit={r => go("edit", r.id)}
          onDelete={del}
          onView={r => go("view", r.id)}
        />
      )}
    </div>
  );
}

function SearchBar({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
}) {
  return (
    <div className="relative mb-6">
      <Search
        className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
        size={18}
      />

      <input
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full max-w-lg rounded-xl border border-slate-200 bg-white py-2.5 pl-12 pr-4 text-sm shadow-sm outline-none focus:border-accent-blue"
      />
    </div>
  );
}

function FilterBar() {
  return (
    <div className="mb-8 flex items-center gap-2">
      <button className="rounded-lg border border-slate-200 p-2 text-slate-500">
        <Filter size={18} />
      </button>

      <div className="flex items-center gap-2 rounded-full bg-accent-blue px-3 py-1.5 text-xs font-bold uppercase text-white">
        API Connected
        <X size={14} />
      </div>

      <button className="flex items-center gap-2 rounded-full border border-slate-200 px-4 py-1.5 text-xs text-slate-600">
        Status
        <ChevronDown size={14} />
      </button>
    </div>
  );
}

function Loading() {
  return (
    <div className="py-20 text-center text-sm text-slate-400">
      Synchronizing with server...
    </div>
  );
}