"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import ListToolbar, { applyListFilters, type ListFilterValues } from "@/components/ui/ListToolbar";
import type { EmployeeRosterData } from "@/types/hr/employee-roster";
import type { HrSelectOption } from "@/types/hr/hr";
import { fetchEmployeeOptions } from "@/services/hr/employee-service";
import { fetchShiftOptions } from "@/services/hr/shift-service";
import { deleteEmployeeRoster, fetchEmployeeRosters } from "@/services/hr/employee-roster-service";

export default function EmployeeRosterPage() {
  const router = useRouter();

  const [data, setData] = useState<EmployeeRosterData[]>([]),
    [employees, setEmployees] = useState<HrSelectOption[]>([]),
    [shifts, setShifts] = useState<HrSelectOption[]>([]),
    [loading, setLoading] = useState(true),
    [searchTerm, setSearchTerm] = useState(""),
    [currentPage, setCurrentPage] = useState(1),
    [totalItems, setTotalItems] = useState(0),
    [errorMessage, setErrorMessage] = useState("");
  const [listFilters, setListFilters] = useState<ListFilterValues>({});

  const seq = useRef(0),
    itemsPerPage = 10;

  const employeeLabels = useMemo(
    () => Object.fromEntries(employees.map(o => [o.value, o.label])) as Record<string, string>,
    [employees]
  ),
    shiftLabels = useMemo(
      () => Object.fromEntries(shifts.map(o => [o.value, o.label])) as Record<string, string>,
      [shifts]
    );

  const columns: Column<EmployeeRosterData>[] = [
    {
      header: "Employee",
      key: "employee",
      render: r =>
        <span className="font-semibold text-slate-900">
          {r.employee || (r.employeeId ? employeeLabels[String(r.employeeId)] : "") || (r.employeeId ? `Employee #${r.employeeId}` : "—")}
        </span>
    },
    {
      header: "Duty Date",
      key: "dutyDate",
      className: "font-mono text-xs text-slate-500"
    },
    {
      header: "Shift",
      key: "shift",
      render: r =>
        <span className="text-slate-600">
          {r.shift || (r.shiftId ? shiftLabels[String(r.shiftId)] : "") || (r.shiftId ? `Shift #${r.shiftId}` : "—")}
        </span>
    },
    {
      header: "Holiday",
      key: "holiday",
      render: r =>
        <Badge variant={r.holiday ? "warning" : "neutral"}>
          {r.holiday ? "Yes" : "No"}
        </Badge>
    },
    {
      header: "Weekly Off",
      key: "weeklyOff",
      render: r =>
        <Badge variant={r.weeklyOff ? "blue" : "neutral"}>
          {r.weeklyOff ? "Yes" : "No"}
        </Badge>
    }
  ];

  const load = useCallback(async () => {
    const id = ++seq.current;

    try {
      setLoading(true);
      setErrorMessage("");

      const [a, e, s] = await Promise.allSettled([
        fetchEmployeeRosters({
          page: currentPage,
          limit: itemsPerPage,
          search: searchTerm
        }),
        fetchEmployeeOptions(),
        fetchShiftOptions()
      ]);

      if (id !== seq.current) return;
      if (a.status === "rejected") throw a.reason;

      setData(a.value.data);
      setTotalItems(a.value.total);
      setEmployees(e.status === "fulfilled" ? e.value : []);
      setShifts(s.status === "fulfilled" ? s.value : []);
    } catch (error) {
      if (id !== seq.current) return;

      setData([]);
      setTotalItems(0);
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Failed to fetch employee rosters."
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

  const go = (mode: "create" | "edit" | "view", id?: string | number) => {
    if (mode === "create") {
      router.push("/hr/employeeroster/new");
      return;
    }

    if (id == null) return;

    router.push(
      `/hr/employeeroster/${encodeURIComponent(String(id))}${mode === "view" ? "?mode=view" : ""}`
    );
  };

  const del = async (r: EmployeeRosterData) => {
    if (!confirm("Delete this employee roster record?")) return;

    try {
      await deleteEmployeeRoster(r.id);

      if (data.length === 1 && currentPage > 1)
        setCurrentPage(p => p - 1);
      else
        await load();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Failed to delete employee roster."
      );
    }
  };

  const filteredData = applyListFilters(data, listFilters);

  return <div className="min-h-screen bg-white p-10 font-sans">
    <div className="mb-10 flex items-center justify-between">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">
          Employee Roster Management
        </h1>

        <p className="text-xs text-slate-500">
          Maintain employee duty date, shift and roster flags.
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

    {errorMessage &&
      <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
        {errorMessage}
      </div>
    }

    <ListToolbar
      searchValue={searchTerm}
      onSearchChange={(value) => {
        setSearchTerm(value);
        setCurrentPage(1);
      }}
      searchPlaceholder="Search by employee, duty date or shift..."
      records={data}
      filterLabels={["Shift", "Duty Date"]}
      filterValues={listFilters}
      onFilterChange={(values) => {
        setListFilters(values);
        setCurrentPage(1);
      }}
    />

    {loading ?
      <div className="py-20 text-center text-sm text-slate-400">
        Synchronizing with server...
      </div>
      :
      <DataTable
        columns={columns}
        data={filteredData}
        currentPage={currentPage}
        totalPages={Math.max(1, Math.ceil(totalItems / itemsPerPage))}
        onPageChange={setCurrentPage}
        totalItems={totalItems}
        itemsPerPage={itemsPerPage}
        onEdit={r => go("edit", r.id)}
        onDelete={del}
        onView={r => go("view", r.id)}
      />
    }
  </div>;
}