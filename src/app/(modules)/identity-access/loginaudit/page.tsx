"use client";

import { useCallback, useEffect, useRef, useState } from "react"; import { DataTable, type Column } from "@/components/ui/DataTable";
import ListToolbar, { applyListFilters, type ListFilterValues } from "@/components/ui/ListToolbar";
import { fetchLoginAudits, type LoginAuditRecord } from "@/services/identity-access/login-audit-service";

export default function LoginAuditPage() {
  const [data, setData] = useState<LoginAuditRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [listFilters, setListFilters] = useState<ListFilterValues>({});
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
      const result = await fetchLoginAudits({
        page: currentPage,
        limit: itemsPerPage,
        search: searchTerm,
      });

      if (requestId !== requestSequence.current) return;
      setData(result.data);
      setTotalItems(result.total);
    } catch (error) {
      if (requestId !== requestSequence.current) return;
      console.error("Failed to fetch login audits:", error);
      setData([]);
      setTotalItems(0);
      setErrorMessage(error instanceof Error ? error.message : "Failed to fetch login audits.");
    } finally {
      if (requestId === requestSequence.current) setLoading(false);
    }
  }, [currentPage, searchTerm]);

  useEffect(() => {
    void loadRecords();
    return () => {
      requestSequence.current += 1;
    };
  }, [loadRecords]);

  const columns: Column<LoginAuditRecord>[] = [
    {
      header: "Timestamp",
      key: "loginAt",
      render: (item) => (
        <span className="text-[13px] font-medium text-slate-700">
          {item.loginAt ? new Date(item.loginAt).toLocaleString() : "—"}
        </span>
      ),
    },
    {
      header: "User",
      key: "username",
      render: (item) => (
        <span className="font-semibold text-slate-900">{item.username || "—"}</span>
      ),
    },
    {
      header: "IP Address",
      key: "ipAddress",
      render: (item) => (
        <span className="font-mono text-[13px] text-slate-500">{item.ipAddress || "—"}</span>
      ),
    },
    {
      header: "Device / Browser",
      key: "deviceInfo",
      render: (item) => (
        <span className="text-[13px] text-slate-500 truncate block max-w-[200px]" title={item.deviceInfo}>
          {item.deviceInfo || "—"}
        </span>
      ),
    },
    {
      header: "Status",
      key: "success",
      render: (item) => (
        <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${item.success ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
          {item.success ? "Success" : "Failed"}
        </span>
      ),
    },
    {
      header: "Reason",
      key: "failureReason",
      render: (item) => (
        <span className="text-[13px] text-slate-500">{item.failureReason || "—"}</span>
      ),
    },
  ];

  const filteredData = applyListFilters(data, listFilters);

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Login Audits
          </h1>
          <p className="text-xs font-medium text-slate-500">
            Identity & Access Management
          </p>
        </div>
      </div>

      {errorMessage && (
        <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
          {errorMessage}
        </div>
      )}

      <ListToolbar
        searchValue={searchTerm}
        onSearchChange={(value) => {
          setSearchTerm(value);
          setCurrentPage(1);
        }}
        searchPlaceholder="Search by username, IP, or device..."
        records={data}
        filterLabels={["Date Range", "Status"]}
        filterValues={listFilters}
        onFilterChange={(values) => {
          setListFilters(values);
          setCurrentPage(1);
        }}
      />

      {loading ? (
        <div className="py-5">
          <div className="z-50 h-1 w-full overflow-hidden bg-gray-200">
            <div className="h-full animate-linear-loading bg-blue-100" />
          </div>
          <div className="animate-pulse py-20 text-center text-sm text-slate-400">
            Fetching audit logs...
          </div>
        </div>
      ) : (
        <DataTable
          columns={columns}
          data={filteredData}
          currentPage={currentPage}
          totalPages={Math.max(1, Math.ceil(totalItems / itemsPerPage))}
          onPageChange={setCurrentPage}
          totalItems={totalItems}
          itemsPerPage={itemsPerPage}
        />
      )}
    </div>
  );
}
