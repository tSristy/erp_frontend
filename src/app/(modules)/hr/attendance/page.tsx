"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Filter, Plus, Search, X } from "lucide-react";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Badge } from "@/components/ui/Badge";
import type { AttendanceData } from "@/types/hr/attendance";
import type { HrSelectOption } from "@/types/hr/hr";
import { fetchEmployeeOptions } from "@/services/hr/employee-service";
import { fetchShiftOptions } from "@/services/hr/shift-service";
import {
  deleteAttendance,
  fetchAttendances,
} from "@/services/hr/attendance-service";

function formatDateTime(value: string | number | boolean | undefined) {
  const text = String(value ?? "");
  if (!text) return "—";
  return text.replace("T", " ");
}

function getAttendanceStatus(record: AttendanceData) {
  if (record.absent) return "Absent";
  if (record.late) return "Late";
  if (record.earlyOut) return "Early Out";
  return "Present";
}

function getAttendanceVariant(record: AttendanceData) {
  if (record.absent) return "error";
  if (record.late || record.earlyOut) return "warning";
  return "success";
}

export default function AttendancePage() {
  const router = useRouter();
  const [data, setData] = useState<AttendanceData[]>([]);
  const [employeeOptions, setEmployeeOptions] = useState<HrSelectOption[]>([]);
  const [shiftOptions, setShiftOptions] = useState<HrSelectOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");
  const requestSequence = useRef(0);

  const itemsPerPage = 10;
  const permissions = ["hr-create", "hr-edit", "hr-view", "hr-delete"];
  const canCreate = permissions.includes("hr-create");
  const canEdit = permissions.includes("hr-edit");
  const canDelete = permissions.includes("hr-delete");

  const employeeLabelById = useMemo(
    () =>
      Object.fromEntries(
        employeeOptions.map((option) => [option.value, option.label]),
      ) as Record<string, string>,
    [employeeOptions],
  );

  const shiftLabelById = useMemo(
    () =>
      Object.fromEntries(
        shiftOptions.map((option) => [option.value, option.label]),
      ) as Record<string, string>,
    [shiftOptions],
  );

  const columns: Column<AttendanceData>[] = [
    {
      header: "Employee",
      key: "employee",
      render: (record) => {
        const employeeLabel =
          record.employee ||
          (record.employeeId ? employeeLabelById[String(record.employeeId)] : "") ||
          (record.employeeId ? `Employee #${record.employeeId}` : "—");

        return (
          <div className="flex flex-col">
            <span className="font-semibold leading-tight text-slate-900">{employeeLabel}</span>
            <span className="text-[11px] text-slate-500">{record.attendanceDate || "—"}</span>
          </div>
        );
      },
    },
    {
      header: "Shift",
      key: "shift",
      render: (record) => {
        const shiftLabel =
          record.shift ||
          (record.shiftId ? shiftLabelById[String(record.shiftId)] : "") ||
          (record.shiftId ? `Shift #${record.shiftId}` : "—");

        return <span className="text-slate-500">{shiftLabel}</span>;
      },
    },
    {
      header: "In / Out",
      key: "inTime",
      render: (record) => (
        <span className="text-xs text-slate-500">
          {formatDateTime(record.inTime)} → {formatDateTime(record.outTime)}
        </span>
      ),
    },
    {
      header: "Hours",
      key: "workedHours",
      render: (record) => (
        <span className="font-mono text-[13px] text-slate-600">
          {record.workedHours ?? 0}h
        </span>
      ),
    },
    {
      header: "Status",
      key: "absent",
      render: (record) => (
        <Badge variant={getAttendanceVariant(record)}>{getAttendanceStatus(record)}</Badge>
      ),
    },
  ];

  const loadRecords = useCallback(async () => {
    const requestId = ++requestSequence.current;

    try {
      setLoading(true);
      setErrorMessage("");

      const [attendanceResult, employeeResult, shiftResult] = await Promise.allSettled([
        fetchAttendances({
          page: currentPage,
          limit: itemsPerPage,
          search: searchTerm,
        }),
        fetchEmployeeOptions(),
        fetchShiftOptions(),
      ]);

      if (requestId !== requestSequence.current) return;

      if (attendanceResult.status === "rejected") {
        throw attendanceResult.reason;
      }

      setData(attendanceResult.value.data);
      setTotalItems(attendanceResult.value.total);

      if (employeeResult.status === "fulfilled") {
        setEmployeeOptions(employeeResult.value);
      } else {
        setEmployeeOptions([]);
        console.error("Failed to load employee options:", employeeResult.reason);
      }

      if (shiftResult.status === "fulfilled") {
        setShiftOptions(shiftResult.value);
      } else {
        setShiftOptions([]);
        console.error("Failed to load shift options:", shiftResult.reason);
      }
    } catch (error) {
      if (requestId !== requestSequence.current) return;
      console.error("Failed to fetch attendances:", error);
      setData([]);
      setTotalItems(0);
      setErrorMessage(error instanceof Error ? error.message : "Failed to fetch attendances.");
    } finally {
      if (requestId === requestSequence.current) setLoading(false);
    }
  }, [currentPage, searchTerm]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadRecords();
    }, 400);

    return () => {
      clearTimeout(timer);
      requestSequence.current += 1;
    };
  }, [loadRecords]);

  const goToManage = (mode: "create" | "edit" | "view", id?: string | number) => {
    if (mode === "create") {
      router.push("/hr/attendance/new");
      return;
    }

    if (id === undefined || id === null || String(id).trim() === "") return;
    const encodedId = encodeURIComponent(String(id));
    router.push(`/hr/attendance/${encodedId}${mode === "view" ? "?mode=view" : ""}`);
  };

  const handleDelete = async (record: AttendanceData) => {
    if (record.id === "" || record.id === null || record.id === undefined) return;
    const employeeLabel =
      record.employee ||
      (record.employeeId ? employeeLabelById[String(record.employeeId)] : "") ||
      "this employee";

    if (!confirm(`Delete attendance for "${employeeLabel}" on ${record.attendanceDate || "this date"}?`)) {
      return;
    }

    try {
      setErrorMessage("");
      await deleteAttendance(record.id);

      if (data.length === 1 && currentPage > 1) {
        setCurrentPage((page) => Math.max(1, page - 1));
      } else {
        await loadRecords();
      }
    } catch (error) {
      console.error("Failed to delete attendance:", error);
      setErrorMessage(error instanceof Error ? error.message : "Failed to delete attendance.");
    }
  };

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Attendance Management</h1>
          <p className="text-xs font-medium text-slate-500">Maintain daily employee attendance records.</p>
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

      <div className="relative mb-6">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
        <input
          type="text"
          value={searchTerm}
          onChange={(event) => {
            setSearchTerm(event.target.value);
            setCurrentPage(1);
          }}
          placeholder="Search by employee, date or shift..."
          className="w-full max-w-lg rounded-xl border border-slate-200 bg-white py-2.5 pl-12 pr-4 text-sm shadow-sm outline-none transition-all focus:border-accent-blue"
        />
      </div>

      <div className="mb-8 flex items-center gap-2">
        <button type="button" className="rounded-lg border border-slate-200 p-2 text-slate-500 transition-colors hover:bg-slate-50">
          <Filter size={18} />
        </button>
        <div className="flex items-center gap-2 rounded-full bg-accent-blue px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-white">
          API Connected <X size={14} className="cursor-pointer" />
        </div>
        {["Shift", "Exception"].map((filter) => (
          <button
            type="button"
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
          <div className="animate-pulse py-20 text-center text-sm text-slate-400">Synchronizing with server...</div>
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
          onEdit={canEdit ? (record) => goToManage("edit", record.id) : undefined}
          onDelete={canDelete ? handleDelete : undefined}
          onView={(record) => goToManage("view", record.id)}
        />
      )}
    </div>
  );
}
