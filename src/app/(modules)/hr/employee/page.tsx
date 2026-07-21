"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Filter, Plus, Search, X } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import type { EmployeeData } from "@/types/hr/hr";
import { fetchEmployees } from "@/services/hr/hr-service";

const columns: Column<EmployeeData>[] = [
  {
    header: "Employee",
    key: "fullName",
    render: (record) => (
      <div className="flex flex-col">
        <span className="font-semibold leading-tight text-slate-900">{record.fullName}</span>
        <span className="font-mono text-[11px] text-slate-500">{record.employeeCode}</span>
      </div>
    ),
  },
  {
    header: "Contact",
    key: "mobile",
    render: (record) => (
      <div className="flex flex-col">
        <span className="text-slate-700">{record.mobile}</span>
        <span className="text-xs text-slate-400">{record.email}</span>
      </div>
    ),
  },
  { header: "Department", key: "department", className: "text-slate-500" },
  { header: "Designation", key: "designation", className: "text-slate-500" },
  { header: "Joining Date", key: "joiningDate", className: "font-mono text-xs text-slate-500" },
  {
    header: "Status",
    key: "active",
    render: (record) => <Badge variant={record.active ? "success" : "neutral"}>{record.active ? "Active" : "Inactive"}</Badge>,
  },
];

export default function EmployeePage() {
  const router = useRouter();
  const [data, setData] = useState<EmployeeData[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const itemsPerPage = 10;
  const permissions = ["hr-create", "hr-edit", "hr-view", "hr-delete"];
  const canCreate = permissions.includes("hr-create");
  const canEdit = permissions.includes("hr-edit");
  const canDelete = permissions.includes("hr-delete");

  useEffect(() => {
    let cancelled = false;

    async function loadRecords() {
      try {
        setLoading(true);
        const result = await fetchEmployees({ page: currentPage, limit: itemsPerPage, search: searchTerm });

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
        if (!cancelled) setLoading(false);
      }
    }

    loadRecords();

    return () => {
      cancelled = true;
    };
  }, [currentPage, searchTerm]);

  const goToManage = (mode: "create" | "edit" | "view", item?: EmployeeData) => {
    if (mode === "create") {
      router.push("/hr/employee/new");
      return;
    }

    if (!item) return;

    const modeQuery = mode === "view" ? "?mode=view" : "";
    router.push(`/hr/employee/${item.id}${modeQuery}`);
  };

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Employee Management</h1>
          <p className="text-xs font-medium text-slate-500">Maintain employee profile, education, experience and salary information.</p>
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={() => goToManage("create")}
            className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700"
          >
            <Plus size={16} strokeWidth={3} />
            Add Employee
          </button>
        )}
      </div>

      <div className="relative mb-6">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
        <input
          type="text"
          value={searchTerm}
          onChange={(event) => {
            setSearchTerm(event.target.value);
            setCurrentPage(1);
          }}
          placeholder="Search by code, employee, mobile, email, department or designation..."
          className="w-full max-w-lg rounded-xl border border-slate-200 bg-white py-2.5 pl-12 pr-4 text-sm shadow-sm outline-none transition-all focus:border-accent-blue"
        />
      </div>

      <div className="mb-8 flex items-center gap-2">
        <button className="rounded-lg border border-slate-200 p-2 text-slate-500 transition-colors hover:bg-slate-50">
          <Filter size={18} />
        </button>
        <div className="flex items-center gap-2 rounded-full bg-accent-blue px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide text-white">
          Active <X size={14} className="cursor-pointer" />
        </div>
        {["Department", "Designation", "Branch"].map((filter) => (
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
          <div className="animate-pulse py-20 text-center text-sm text-slate-400">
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
          onEdit={canEdit ? (record) => goToManage("edit", record) : undefined}
          onDelete={canDelete ? (record) => console.log("Delete", record) : undefined}
          onView={(record) => goToManage("view", record)}
        />
      )}
    </div>
  );
}
