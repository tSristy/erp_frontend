"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Search, Filter, ChevronDown, Eye, X } from "lucide-react";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { fetchSystemAudits, type SystemAuditLogRecord } from "@/services/identity-access/system-audit-service";

export default function SystemAuditPage() {
  const [data, setData] = useState<SystemAuditLogRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");
  const requestSequence = useRef(0);
  const itemsPerPage = 10;

  const [selectedLog, setSelectedLog] = useState<SystemAuditLogRecord | null>(null);

  const loadRecords = useCallback(async () => {
    const requestId = ++requestSequence.current;
    try {
      setLoading(true);
      setErrorMessage("");
      const result = await fetchSystemAudits({
        page: currentPage,
        limit: itemsPerPage,
        search: searchTerm,
      });

      if (requestId !== requestSequence.current) return;
      setData(result.data);
      setTotalItems(result.total);
    } catch (error) {
      if (requestId !== requestSequence.current) return;
      console.error("Failed to fetch system audits:", error);
      setData([]);
      setTotalItems(0);
      setErrorMessage(error instanceof Error ? error.message : "Failed to fetch system audits.");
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

  const columns: Column<SystemAuditLogRecord>[] = [
    {
      header: "Timestamp",
      key: "changedAt",
      render: (item) => (
        <span className="text-[13px] font-medium text-slate-700">
          {item.changedAt ? new Date(item.changedAt).toLocaleString() : "—"}
        </span>
      ),
    },
    {
      header: "Entity",
      key: "entityName",
      render: (item) => (
        <span className="font-semibold text-slate-900">{item.entityName}</span>
      ),
    },
    {
      header: "Record ID",
      key: "entityId",
      render: (item) => (
        <span className="font-mono text-[13px] text-slate-500">{item.entityId}</span>
      ),
    },
    {
      header: "Action",
      key: "action",
      render: (item) => {
        let color = "bg-slate-100 text-slate-700";
        if (item.action === "INSERT") color = "bg-emerald-100 text-emerald-700";
        if (item.action === "UPDATE") color = "bg-blue-100 text-blue-700";
        if (item.action === "DELETE") color = "bg-red-100 text-red-700";
        return (
          <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider ${color}`}>
            {item.action}
          </span>
        );
      },
    },
    {
      header: "User",
      key: "changedBy",
      render: (item) => (
        <span className="font-semibold text-slate-700">{item.changedBy || "SYSTEM"}</span>
      ),
    },
    {
      header: "",
      key: "id",
      render: (item) => (
        <button
          onClick={() => setSelectedLog(item)}
          className="flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold uppercase text-accent-blue hover:bg-blue-50 transition-colors"
        >
          <Eye size={14} /> View
        </button>
      ),
    },
  ];

  const formatJson = (jsonStr: string) => {
    if (!jsonStr) return "null";
    try {
      return JSON.stringify(JSON.parse(jsonStr), null, 2);
    } catch {
      return jsonStr;
    }
  };

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            System Audits
          </h1>
          <p className="text-xs font-medium text-slate-500">
            Identity & Access Management / CRUD Log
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
          placeholder="Search by entity, ID, user, or action..."
          className="w-full max-w-lg rounded-xl border border-slate-200 bg-white py-2.5 pl-12 pr-4 text-sm shadow-sm outline-none transition-all focus:border-accent-blue"
        />
      </div>

      <div className="mb-8 flex items-center gap-2">
        <button className="rounded-lg border border-slate-200 p-2 text-slate-500 transition-colors hover:bg-slate-50">
          <Filter size={18} />
        </button>
        {["Date Range", "Entity", "Action"].map((filter) => (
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
            Fetching system audits...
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

      {/* View Modal */}
      {selectedLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 p-6">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Audit Detail</h2>
                <p className="text-xs text-slate-500 mt-1">
                  {selectedLog.entityName} #{selectedLog.entityId} — Modified by {selectedLog.changedBy} on {new Date(selectedLog.changedAt).toLocaleString()}
                </p>
              </div>
              <button onClick={() => setSelectedLog(null)} className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
                <X size={20} />
              </button>
            </div>
            <div className="flex-1 overflow-auto p-6 bg-slate-50 flex gap-6">
              <div className="flex-1">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">Old State</h3>
                <pre className="bg-slate-900 text-slate-300 p-4 rounded-xl text-[13px] font-mono overflow-auto h-[400px]">
                  {formatJson(selectedLog.oldState)}
                </pre>
              </div>
              <div className="flex-1">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">New State</h3>
                <pre className="bg-slate-900 text-emerald-400 p-4 rounded-xl text-[13px] font-mono overflow-auto h-[400px]">
                  {formatJson(selectedLog.newState)}
                </pre>
              </div>
            </div>
            <div className="border-t border-slate-100 p-4 flex justify-end bg-white rounded-b-2xl">
              <button onClick={() => setSelectedLog(null)} className="rounded-lg bg-slate-900 px-6 py-2 text-sm font-bold text-white hover:bg-slate-800">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
