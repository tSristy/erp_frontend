"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Filter, Plus, Search, X } from "lucide-react";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Badge } from "@/components/ui/Badge";
import type { MobileAttendanceData } from "@/types/hr/mobile-attendance";
import type { HrSelectOption } from "@/types/hr/hr";
import { fetchEmployeeOptions } from "@/services/hr/employee-service";
import {
  deleteMobileAttendance,
  fetchMobileAttendances,
} from "@/services/hr/mobile-attendance-service";

export default function MobileAttendancePage() {
  const router = useRouter();

  const [data, setData] = useState<MobileAttendanceData[]>([]);
  const [employees, setEmployees] = useState<HrSelectOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");

  const seq = useRef(0);
  const itemsPerPage = 10;

  const labels = useMemo(
    () =>
      Object.fromEntries(
        employees.map((o) => [o.value, o.label])
      ) as Record<string, string>,
    [employees]
  );

  const columns: Column<MobileAttendanceData>[] = [
    {
      header: "Employee",
      key: "employee",
      render: (r) => (
        <div className="flex flex-col">
          <span className="font-semibold text-slate-900">
            {r.employee ||
              (r.employeeId
                ? labels[String(r.employeeId)]
                : "") ||
              (r.employeeId
                ? `Employee #${r.employeeId}`
                : "—")}
          </span>

          <span className="text-[11px] text-slate-500">
            {formatDateTime(r.attendanceTime)}
          </span>
        </div>
      ),
    },
    {
      header: "Type",
      key: "attendanceType",
      render: (r) => (
        <Badge variant={r.attendanceType === "IN" ? "success" : "blue"}>
          {r.attendanceType || "—"}
        </Badge>
      ),
    },
    {
      header: "Latitude",
      key: "latitude",
      className: "font-mono text-slate-500",
    },
    {
      header: "Longitude",
      key: "longitude",
      className: "font-mono text-slate-500",
    },
  ];

  const load = useCallback(async () => {
    const id = ++seq.current;

    try {
      setLoading(true);
      setErrorMessage("");

      const [a, e] = await Promise.allSettled([
        fetchMobileAttendances({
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
    } catch (error) {
      if (id !== seq.current) return;

      setData([]);
      setTotalItems(0);
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Failed to fetch mobile attendances."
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
      router.push("/hr/mobileattendance/new");
      return;
    }

    if (id == null) return;

    router.push(
      `/hr/mobileattendance/${encodeURIComponent(String(id))}${
        mode === "view" ? "?mode=view" : ""
      }`
    );
  };

  const del = async (r: MobileAttendanceData) => {
    if (!confirm("Delete this mobile attendance record?")) return;

    try {
      await deleteMobileAttendance(r.id);

      if (data.length === 1 && currentPage > 1)
        setCurrentPage((p) => p - 1);
      else await load();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Failed to delete mobile attendance."
      );
    }
  };

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">
            Mobile Attendance Management
          </h1>

          <p className="text-xs text-slate-500">
            Maintain mobile GPS-based attendance punches.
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

      <div className="relative mb-6">
        <Search
          className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
          size={18}
        />

        <input
          value={searchTerm}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            setCurrentPage(1);
          }}
          placeholder="Search by employee, type or time..."
          className="w-full max-w-lg rounded-xl border border-slate-200 bg-white py-2.5 pl-12 pr-4 text-sm shadow-sm outline-none focus:border-accent-blue"
        />
      </div>

      <div className="mb-8 flex items-center gap-2">
        <button className="rounded-lg border border-slate-200 p-2 text-slate-500">
          <Filter size={18} />
        </button>

        <div className="flex items-center gap-2 rounded-full bg-accent-blue px-3 py-1.5 text-xs font-bold uppercase text-white">
          API Connected
          <X size={14} />
        </div>

        {["Type", "Location"].map((x) => (
          <button
            key={x}
            className="flex items-center gap-2 rounded-full border border-slate-200 px-4 py-1.5 text-xs text-slate-600"
          >
            {x}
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
          onEdit={(r) => go("edit", r.id)}
          onDelete={del}
          onView={(r) => go("view", r.id)}
        />
      )}
    </div>
  );
}

function formatDateTime(value: string) {
  return value ? value.replace("T", " ") : "—";
}