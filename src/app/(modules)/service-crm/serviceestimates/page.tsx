"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import type { ServiceEstimateRecord } from "@/types/service-crm/service-estimate";
import { fetchServiceEstimates } from "@/services/service-crm/service-estimate-service";

const columns: Column<ServiceEstimateRecord>[] = [
  {
    header: "ID",
    key: "id",
    render: (record) => (
      <span className="font-mono text-xs font-semibold text-slate-500">
        #{record.id}
      </span>
    ),
  },
  {
    header: "Request ID",
    key: "request",
    render: (record) => (
      <span className="text-slate-600">
        {record.serviceRequest?.id || record.serviceRequestId || "—"}
      </span>
    ),
  },
  {
    header: "Labor",
    key: "labor",
    render: (record) => (
      <span className="font-semibold tabular-nums text-slate-700">
        {Number(record.totalLaborAmount || 0).toFixed(2)}
      </span>
    ),
  },
  {
    header: "Parts",
    key: "parts",
    render: (record) => (
      <span className="font-semibold tabular-nums text-slate-700">
        {Number(record.totalPartsAmount || 0).toFixed(2)}
      </span>
    ),
  },
  {
    header: "Total",
    key: "total",
    render: (record) => (
      <span className="font-bold tabular-nums text-slate-900">
        {(Number(record.totalLaborAmount || 0) +
          Number(record.totalPartsAmount || 0)).toFixed(2)}
      </span>
    ),
  },
  {
    header: "Status",
    key: "status",
    render: (record) => (
      <Badge
        variant={
          record.status === "APPROVED"
            ? "success"
            : record.status === "REJECTED"
              ? "error"
              : record.status === "SENT"
                ? "blue"
                : "neutral"
        }
      >
        {record.status || "—"}
      </Badge>
    ),
  },
];

export default function ServiceEstimatesPage() {
  const router = useRouter();
  const [data, setData] = useState<ServiceEstimateRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    let cancelled = false;

    fetchServiceEstimates()
      .then((records) => {
        if (!cancelled) setData(records);
      })
      .catch((err) => {
        if (!cancelled) {
          setData([]);
          setError(
            err instanceof Error
              ? err.message
              : "Failed to fetch service estimates.",
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const filteredData = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return data;

    return data.filter((record) =>
      `${record.serviceRequestId ?? ""} ${record.totalLaborAmount} ${record.totalPartsAmount} ${record.status}`.toLowerCase().includes(term),
    );
  }, [data, searchTerm]);

  const totalPages = Math.max(1, Math.ceil(filteredData.length / itemsPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const pageData = filteredData.slice(
    (safePage - 1) * itemsPerPage,
    safePage * itemsPerPage,
  );

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between gap-6">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Service Estimates
          </h1>
          <p className="text-xs font-medium text-slate-500">
            Create and manage estimates for service work.
          </p>
        </div>

        <button
          type="button"
          onClick={() => router.push("/service-crm/serviceestimates/new")}
          className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700"
        >
          <Plus size={16} strokeWidth={3} />
          Create new
        </button>
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
          {error}
        </div>
      )}

      <div className="relative mb-6 max-w-lg">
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
          placeholder="Search service estimates..."
          className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-12 pr-4 text-sm outline-none transition-all focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5"
        />
      </div>

      {loading ? (
        <div className="rounded-2xl border border-slate-100 bg-white px-6 py-20 text-center text-sm text-slate-400 shadow-sm">
          Loading records...
        </div>
      ) : (
        <DataTable
          columns={columns}
          data={pageData}
          currentPage={safePage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
          totalItems={filteredData.length}
          itemsPerPage={itemsPerPage}
          onEdit={(record) => router.push(`/service-crm/serviceestimates/${record.id}`)}
        />
      )}
    </div>
  );
}
