"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { DataTable, type Column } from "@/components/ui/DataTable";
import ListToolbar, { applyListFilters, type ListFilterValues } from "@/components/ui/ListToolbar";
import type { EmployeePromotionData } from "@/types/hr/employee-promotion";
import type { HrSelectOption } from "@/types/hr/hr";
import { fetchEmployeeOptions } from "@/services/hr/employee-service";
import { fetchDesignationOptions } from "@/services/hr/designation-service";
import { deleteEmployeePromotion, fetchEmployeePromotions } from "@/services/hr/employee-promotion-service";

export default function EmployeePromotionPage() {
  const router = useRouter();

  const [data, setData] = useState<EmployeePromotionData[]>([]),
    [employees, setEmployees] = useState<HrSelectOption[]>([]),
    [designations, setDesignations] = useState<HrSelectOption[]>([]);

  const [loading, setLoading] = useState(true),
    [searchTerm, setSearchTerm] = useState(""),
    [currentPage, setCurrentPage] = useState(1),
    [totalItems, setTotalItems] = useState(0),
    [errorMessage, setErrorMessage] = useState("");
  const [listFilters, setListFilters] = useState<ListFilterValues>({});

  const seq = useRef(0),
    itemsPerPage = 10;

  const emp = useMemo(
    () => Object.fromEntries(employees.map(o => [o.value, o.label])) as Record<string, string>,
    [employees]
  );

  const des = useMemo(
    () => Object.fromEntries(designations.map(o => [o.value, o.label])) as Record<string, string>,
    [designations]
  );

  const columns: Column<EmployeePromotionData>[] = [
    {
      header: "Employee",
      key: "employee",
      render: r =>
        <span className="font-semibold text-slate-900">
          {r.employee || (r.employeeId ? emp[String(r.employeeId)] : "") || (r.employeeId ? `Employee #${r.employeeId}` : "—")}
        </span>
    },
    {
      header: "Previous Designation",
      key: "previousDesignation",
      render: r =>
        <span className="text-slate-500">
          {r.previousDesignation || (r.previousDesignationId ? des[String(r.previousDesignationId)] : "") || "—"}
        </span>
    },
    {
      header: "New Designation",
      key: "newDesignation",
      render: r =>
        <span className="font-semibold text-slate-700">
          {r.newDesignation || (r.newDesignationId ? des[String(r.newDesignationId)] : "") || "—"}
        </span>
    },
    {
      header: "Promotion Date",
      key: "promotionDate",
      className: "font-mono text-xs text-slate-500"
    },
    {
      header: "Remarks",
      key: "remarks",
      className: "text-slate-500"
    }
  ];

  const load = useCallback(async () => {
    const id = ++seq.current;

    try {
      setLoading(true);
      setErrorMessage("");

      const [a, e, d] = await Promise.allSettled([
        fetchEmployeePromotions({
          page: currentPage,
          limit: itemsPerPage,
          search: searchTerm
        }),
        fetchEmployeeOptions(),
        fetchDesignationOptions()
      ]);

      if (id !== seq.current) return;
      if (a.status === "rejected") throw a.reason;

      setData(a.value.data);
      setTotalItems(a.value.total);
      setEmployees(e.status === "fulfilled" ? e.value : []);
      setDesignations(d.status === "fulfilled" ? d.value : []);
    } catch (e) {
      if (id !== seq.current) return;

      setData([]);
      setTotalItems(0);
      setErrorMessage(e instanceof Error ? e.message : "Failed to fetch employee promotions.");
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
      router.push("/hr/employeepromotion/new");
      return;
    }

    if (id == null) return;

    router.push(`/hr/employeepromotion/${encodeURIComponent(String(id))}${mode === "view" ? "?mode=view" : ""}`);
  };

  const del = async (r: EmployeePromotionData) => {
    if (!confirm("Delete this employee promotion record?")) return;

    try {
      await deleteEmployeePromotion(r.id);

      if (data.length === 1 && currentPage > 1)
        setCurrentPage(p => p - 1);
      else
        await load();
    } catch (e) {
      setErrorMessage(e instanceof Error ? e.message : "Failed to delete employee promotion.");
    }
  };

  const filteredData = applyListFilters(data, listFilters);

  return <div className="min-h-screen bg-white p-10 font-sans">
    <div className="mb-10 flex items-center justify-between">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">
          Employee Promotion Management
        </h1>

        <p className="text-xs font-medium text-slate-500">
          Maintain employee designation promotion records.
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
      searchPlaceholder="Search promotions..."
      records={data}
      filterLabels={["Status"]}
      filterValues={listFilters}
      onFilterChange={(values) => {
        setListFilters(values);
        setCurrentPage(1);
      }}
    />

    {loading ?
      <Loading />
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
        onPrint={r => window.open(`/print/hr/employee-promotion/${encodeURIComponent(String(r.id))}`, "_blank")}
      />
    }
  </div>;
}

function Loading() {
  return <div className="py-20 text-center text-sm text-slate-400">
    Synchronizing with server...
  </div>;
}