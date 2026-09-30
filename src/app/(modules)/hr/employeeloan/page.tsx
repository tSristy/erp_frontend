"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { DataTable, type Column } from "@/components/ui/DataTable";
import ListToolbar, { applyListFilters, type ListFilterValues } from "@/components/ui/ListToolbar";
import type { EmployeeLoanData } from "@/types/hr/employee-loan";
import type { HrSelectOption } from "@/types/hr/hr";
import { fetchEmployeeOptions } from "@/services/hr/employee-service";
import { deleteEmployeeLoan, fetchEmployeeLoans } from "@/services/hr/employee-loan-service";

export default function EmployeeLoanPage() {
  const router = useRouter();
  const [data, setData] = useState<EmployeeLoanData[]>([]);
  const [employees, setEmployees] = useState<HrSelectOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [listFilters, setListFilters] = useState<ListFilterValues>({});
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");
  const requestSequence = useRef(0);

  const itemsPerPage = 10;

  const employeeLabelById = useMemo(
    () =>
      Object.fromEntries(
        employees.map((item) => [item.value, item.label]),
      ) as Record<string, string>,
    [employees],
  );

  const columns: Column<EmployeeLoanData>[] = [
    {
      header: "Employee",
      key: "employee",
      render: (record) => (
        <span className="font-semibold text-slate-900">
          {record.employee ||
            (record.employeeId
              ? employeeLabelById[String(record.employeeId)]
              : "") ||
            (record.employeeId
              ? `Employee #${record.employeeId}`
              : "—")}
        </span>
      ),
    },
    {
      header: "Amount",
      key: "amount",
      className: "font-mono text-xs font-semibold text-slate-700",
    },
    {
      header: "Installment",
      key: "installment",
      className: "font-mono text-xs text-slate-500",
    },
    {
      header: "Months",
      key: "months",
      className: "text-slate-500",
    },
    {
      header: "Paid Months",
      key: "paidMonths",
      className: "text-slate-500",
    },
  ];

  const loadRecords = useCallback(async () => {
    const requestId = ++requestSequence.current;

    try {
      setLoading(true);
      setErrorMessage("");

      const [loanResult, employeeResult] = await Promise.allSettled([
        fetchEmployeeLoans({
          page: currentPage,
          limit: itemsPerPage,
          search: searchTerm,
        }),
        fetchEmployeeOptions(),
      ]);

      if (requestId !== requestSequence.current) return;

      if (loanResult.status === "rejected") {
        throw loanResult.reason;
      }

      setData(loanResult.value.data);
      setTotalItems(loanResult.value.total);
      setEmployees(
        employeeResult.status === "fulfilled"
          ? employeeResult.value
          : [],
      );
    } catch (error) {
      if (requestId !== requestSequence.current) return;

      setData([]);
      setTotalItems(0);
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Failed to fetch employee loans.",
      );
    } finally {
      if (requestId === requestSequence.current) {
        setLoading(false);
      }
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
    id?: string | number,
  ) => {
    if (mode === "create") {
      router.push("/hr/employeeloan/new");
      return;
    }

    if (id === undefined || id === null) return;

    const suffix = mode === "view" ? "?mode=view" : "";
    router.push(
      `/hr/employeeloan/${encodeURIComponent(String(id))}${suffix}`,
    );
  };

  const handleDelete = async (record: EmployeeLoanData) => {
    if (!confirm("Delete this employee loan?")) return;

    try {
      setErrorMessage("");
      await deleteEmployeeLoan(record.id);

      if (data.length === 1 && currentPage > 1) {
        setCurrentPage((page) => page - 1);
      } else {
        await loadRecords();
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Failed to delete employee loan.",
      );
    }
  };

  const filteredData = applyListFilters(data, listFilters);

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Employee Loan Management
          </h1>
          <p className="text-xs font-medium text-slate-500">
            Maintain employee loan records and recovery terms.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/*<button
            type="button"
            onClick={() => router.push("/hr/loaninstallment")}
            className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-bold uppercase text-slate-600 transition-colors hover:bg-slate-50"
          >
            Installments
          </button>*/}

          <button
            type="button"
            onClick={() => goToManage("create")}
            className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700 hover:cursor-pointer"
          >
            <Plus size={16} strokeWidth={3} />
            Create new
          </button>
        </div>
      </div>

      {errorMessage && (
        <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
          {errorMessage}
        </div>
      )}

      <ListToolbar
        searchValue={searchTerm}
        onSearchChange={(value) => {
          setSearchTerm(value);
          setCurrentPage(1);
        }}
        searchPlaceholder="Search employee loans..."
        records={data}
        filterLabels={["Employee"]}
        filterValues={listFilters}
        onFilterChange={(values) => {
          setListFilters(values);
          setCurrentPage(1);
        }}
      />

      {loading ? (
        <div className="py-20 text-center text-sm text-slate-400">
          Synchronizing with server...
        </div>
      ) : (
        <DataTable
          columns={columns}
          data={filteredData}
          currentPage={currentPage}
          totalPages={Math.max(
            1,
            Math.ceil(totalItems / itemsPerPage),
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
