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
import { Badge } from "@/components/ui/Badge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import type { PayslipData } from "@/types/hr/payslip";
import type { HrSelectOption } from "@/types/hr/hr";
import { fetchEmployeeOptions } from "@/services/hr/employee-service";
import { fetchPayrollProcessOptions } from "@/services/hr/payroll-process-service";
import {
  deletePayslip,
  fetchPayslips,
} from "@/services/hr/payslip-service";

export default function PayslipPage() {
  const router = useRouter();

  const [data, setData] = useState<PayslipData[]>([]);
  const [employees, setEmployees] = useState<HrSelectOption[]>([]);
  const [payrolls, setPayrolls] = useState<HrSelectOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");

  const requestSequence = useRef(0);
  const itemsPerPage = 10;

  const employeeById = useMemo(
    () =>
      Object.fromEntries(
        employees.map((item) => [item.value, item.label])
      ) as Record<string, string>,
    [employees]
  );

  const payrollById = useMemo(
    () =>
      Object.fromEntries(
        payrolls.map((item) => [item.value, item.label])
      ) as Record<string, string>,
    [payrolls]
  );

  const columns: Column<PayslipData>[] = [
    {
      header: "Employee",
      key: "employee",
      render: (record) => (
        <div className="flex flex-col">
          <span className="font-semibold text-slate-900">
            {record.employee ||
              (record.employeeId
                ? employeeById[String(record.employeeId)]
                : "") ||
              (record.employeeId
                ? `Employee #${record.employeeId}`
                : "—")}
          </span>
          <span className="text-[11px] text-slate-500">
            {record.payrollProcess ||
              (record.payrollProcessId
                ? payrollById[String(record.payrollProcessId)]
                : "") ||
              (record.payrollProcessId
                ? `Payroll #${record.payrollProcessId}`
                : "—")}
          </span>
        </div>
      ),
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
      header: "Net Payable",
      key: "netPayable",
      className: "font-mono text-xs font-semibold text-slate-700",
    },
    {
      header: "Status",
      key: "status",
      render: (record) => (
        <Badge
          variant={
            record.status === "Paid"
              ? "success"
              : record.status === "Generated"
                ? "blue"
                : "warning"
          }
        >
          {record.status || "—"}
        </Badge>
      ),
    },
  ];

  const loadRecords = useCallback(async () => {
    const requestId = ++requestSequence.current;

    try {
      setLoading(true);
      setErrorMessage("");

      const [records, employeeOptions, payrollOptions] =
        await Promise.allSettled([
          fetchPayslips({
            page: currentPage,
            limit: itemsPerPage,
            search: searchTerm,
          }),
          fetchEmployeeOptions(),
          fetchPayrollProcessOptions(),
        ]);

      if (requestId !== requestSequence.current) return;

      if (records.status === "rejected") throw records.reason;

      setData(records.value.data);
      setTotalItems(records.value.total);
      setEmployees(
        employeeOptions.status === "fulfilled"
          ? employeeOptions.value
          : []
      );
      setPayrolls(
        payrollOptions.status === "fulfilled"
          ? payrollOptions.value
          : []
      );
    } catch (error) {
      if (requestId !== requestSequence.current) return;

      setData([]);
      setTotalItems(0);
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Failed to fetch payslips."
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
      router.push("/hr/payslip/new");
      return;
    }

    if (id === undefined || id === null) return;

    router.push(
      `/hr/payslip/${encodeURIComponent(String(id))}${
        mode === "view" ? "?mode=view" : ""
      }`
    );
  };

  const handleDelete = async (record: PayslipData) => {
    if (!confirm("Delete this payslip?")) return;

    try {
      setErrorMessage("");
      await deletePayslip(record.id);

      if (data.length === 1 && currentPage > 1)
        setCurrentPage((page) => page - 1);
      else await loadRecords();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Failed to delete payslip."
      );
    }
  };

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Payslip Management
          </h1>
          <p className="text-xs font-medium text-slate-500">
            Manage employee payslips under the Payroll Process API.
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
          placeholder="Search payslips..."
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