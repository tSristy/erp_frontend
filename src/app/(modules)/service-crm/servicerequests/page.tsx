"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import type { ServiceRequestRecord } from "@/types/service-crm/service-request";
import { fetchServiceRequests } from "@/services/service-crm/service-request-service";

const columns: Column<ServiceRequestRecord>[] = [
  {
    header: "Request No",
    key: "requestNumber",
    render: (record) => (
      <span className="font-semibold text-slate-900">
        {record.requestNumber || `#${record.id}`}
      </span>
    ),
  },
  {
    header: "Customer ID",
    key: "customer",
    render: (record) => (
      <span className="text-slate-600">
        {record.customer?.id || record.customerId || "—"}
      </span>
    ),
  },
  {
    header: "Product ID",
    key: "product",
    render: (record) => (
      <span className="text-slate-600">
        {record.registeredProduct?.id || record.registeredProductId || "—"}
      </span>
    ),
  },
  {
    header: "Description",
    key: "issueDescription",
    render: (record) => (
      <span className="block max-w-xs truncate font-semibold text-slate-900">
        {record.issueDescription || "—"}
      </span>
    ),
  },
  {
    header: "Priority",
    key: "priority",
    render: (record) => (
      <Badge
        variant={
          record.priority === "CRITICAL"
            ? "error"
            : record.priority === "HIGH"
              ? "warning"
              : record.priority === "MEDIUM"
                ? "blue"
                : "neutral"
        }
      >
        {record.priority || "—"}
      </Badge>
    ),
  },
  {
    header: "Status",
    key: "status",
    render: (record) => (
      <Badge
        variant={
          record.status === "CLOSED" || record.status === "RESOLVED"
            ? "success"
            : record.status === "WAITING_PARTS" ||
                record.status === "WAITING_APPROVAL"
              ? "warning"
              : "blue"
        }
      >
        {record.status || "—"}
      </Badge>
    ),
  },
];

export default function ServiceRequestsPage() {
  const router = useRouter();
  const [data, setData] = useState<ServiceRequestRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    let cancelled = false;

    fetchServiceRequests()
      .then((records) => {
        if (!cancelled) setData(records);
      })
      .catch((err) => {
        if (!cancelled) {
          setData([]);
          setError(
            err instanceof Error
              ? err.message
              : "Failed to fetch service requests.",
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
      `${record.requestNumber ?? ""} ${record.customerId ?? ""} ${record.registeredProductId ?? ""} ${record.issueDescription} ${record.priority} ${record.status}`.toLowerCase().includes(term),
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
            Service Requests
          </h1>
          <p className="text-xs font-medium text-slate-500">
            Manage customer service requests and operational status.
          </p>
        </div>

        <button
          type="button"
          onClick={() => router.push("/service-crm/servicerequests/new")}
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
          placeholder="Search service requests..."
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
          onEdit={(record) => router.push(`/service-crm/servicerequests/${record.id}`)}
        />
      )}
    </div>
  );
}
