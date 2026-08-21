"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Search, Filter, X, ChevronDown } from "lucide-react";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { fetchLoginAudits, type LoginAuditRecord } from "@/services/identity-access/login-audit-service";

export default function LoginAuditPage() {
  const [data, setData] = useState<LoginAuditRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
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

      <div className="relative mb-6">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
        <input
          type="text"
          value={searchTerm}
          onChange={(event) => {
            setSearchTerm(event.target.value);
            setCurrentPage(1);
          }}
          placeholder="Search by username, IP, or device..."
          className="w-full max-w-lg rounded-xl border border-slate-200 bg-white py-2.5 pl-12 pr-4 text-sm shadow-sm outline-none transition-all focus:border-accent-blue"
        />
      </div>

      <div className="mb-8 flex items-center gap-2">
        <button className="rounded-lg border border-slate-200 p-2 text-slate-500 transition-colors hover:bg-slate-50">
          <Filter size={18} />
        </button>
        {["Date Range", "Status"].map((filter) => (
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
            Fetching audit logs...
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
        />
      )}
    </div>
  );
}
