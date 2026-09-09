"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Filter, Plus, Search, X } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import type { EmployeeData } from "@/types/hr/employee";
import {
  deleteEmployee,
  fetchEmployees,
} from "@/services/hr/employee-service";
import { fetchDepartmentOptions } from "@/services/hr/department-service";
import { fetchDesignationOptions } from "@/services/hr/designation-service";

export default function EmployeePage() {
  const router = useRouter();
  const [data, setData] = useState<EmployeeData[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");
  const [departmentById, setDepartmentById] = useState<Record<string, string>>({});
  const [designationById, setDesignationById] = useState<Record<string, string>>({});
  const requestSequence = useRef(0);

  const itemsPerPage = 10;
  const permissions = ["hr-create", "hr-edit", "hr-view", "hr-delete"];
  const canCreate = permissions.includes("hr-create");
  const canEdit = permissions.includes("hr-edit");
  const canDelete = permissions.includes("hr-delete");

  const columns: Column<EmployeeData>[] = [
    {
      header: "Employee",
      key: "fullName",
      render: (record) => (
        <div className="flex flex-col">
          <span className="font-semibold leading-tight text-slate-900">
            {record.fullName || "—"}
          </span>
          <span className="font-mono text-xs text-slate-500">
            {record.employeeCode || "—"}
          </span>
        </div>
      ),
    },
    {
      header: "Contact",
      key: "mobile",
      render: (record) => (
        <div className="flex flex-col">
          <span className="text-slate-700">{record.mobile || "—"}</span>
          <span className="text-xs text-slate-400">{record.email || "—"}</span>
        </div>
      ),
    },
    {
      header: "Department",
      key: "department",
      render: (record) => (
        <span className="text-slate-500">
          {record.department ||
            (record.departmentId
              ? departmentById[String(record.departmentId)] || "—"
              : "—")}
        </span>
      ),
    },
    {
      header: "Designation",
      key: "designation",
      render: (record) => (
        <span className="text-slate-500">
          {record.designation ||
            (record.designationId
              ? designationById[String(record.designationId)] || "—"
              : "—")}
        </span>
      ),
    },
    {
      header: "Joining Date",
      key: "joiningDate",
      render: (record) => (
        <span className="font-mono text-xs text-slate-500">
          {record.joiningDate || "—"}
        </span>
      ),
    },
    {
      header: "Status",
      key: "active",
      render: (record) => (
        <Badge variant={record.active ? "success" : "neutral"}>
          {record.active ? "Active" : "Inactive"}
        </Badge>
      ),
    },
  ];

  const loadRecords = useCallback(async () => {
    const requestId = ++requestSequence.current;
    setLoading(true);
    setErrorMessage("");

    try {
      const [employeesResult, departmentsResult, designationsResult] =
        await Promise.all([
          fetchEmployees({
            page: currentPage,
            limit: itemsPerPage,
            search: searchTerm,
          }),
          fetchDepartmentOptions().catch(() => []),
          fetchDesignationOptions().catch(() => []),
        ]);

      if (requestId !== requestSequence.current) return;

      setData(employeesResult.data);
      setTotalItems(employeesResult.total);
      setDepartmentById(
        Object.fromEntries(
          departmentsResult.map((option) => [String(option.value), option.label]),
        ),
      );
      setDesignationById(
        Object.fromEntries(
          designationsResult.map((option) => [String(option.value), option.label]),
        ),
      );
    } catch (error) {
      if (requestId !== requestSequence.current) return;
      console.error("Failed to fetch employees", error);
      setData([]);
      setTotalItems(0);
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to fetch employees.",
      );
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

  const goToManage = (
    mode: "create" | "edit" | "view",
    item?: EmployeeData,
  ) => {
    if (mode === "create") {
      router.push("/hr/employee/new");
      return;
    }

    if (!item?.id) return;

    const encodedId = encodeURIComponent(String(item.id));
    router.push(
      `/hr/employee/${encodedId}${mode === "view" ? "?mode=view" : ""}`,
    );
  };

  const handleDelete = async (record: EmployeeData) => {
    if (!record.id || !confirm(`Delete employee "${record.fullName || record.employeeCode}"?`)) {
      return;
    }

    try {
      setErrorMessage("");
      await deleteEmployee(record.id);

      if (data.length === 1 && currentPage > 1) {
        setCurrentPage((page) => Math.max(1, page - 1));
      } else {
        await loadRecords();
      }
    } catch (error) {
      console.error("Failed to delete employee", error);
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to delete employee.",
      );
    }
  };

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Employee Management
          </h1>
          <p className="text-xs font-medium text-slate-500">
            Maintain employee profile, education, experience and salary information.
          </p>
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
          placeholder="Search by code, employee, mobile, email, department or designation..."
          className="w-full max-w-lg rounded-xl border border-slate-200 bg-white py-2.5 pl-12 pr-4 text-sm shadow-sm outline-none transition-all focus:border-accent-blue"
        />
      </div>

      <div className="mb-8 flex items-center gap-2">
        <button
          type="button"
          className="rounded-lg border border-slate-200 p-2 text-slate-500 transition-colors hover:bg-slate-50"
        >
          <Filter size={18} />
        </button>
        <div className="flex items-center gap-2 rounded-full bg-accent-blue px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-white">
          API Connected <X size={14} className="cursor-pointer" />
        </div>
        {["Department", "Designation", "Branch"].map((filter) => (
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
          onDelete={canDelete ? handleDelete : undefined}
          onView={(record) => goToManage("view", record)}
        />
      )}
    </div>
  );
}
