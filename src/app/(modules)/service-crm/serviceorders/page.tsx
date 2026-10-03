"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import type { ServiceOrderRecord } from "@/types/service-crm/service-order";
import { searchServiceOrders } from "@/services/service-crm/service-order-service";

const columns: Column<ServiceOrderRecord>[] = [
  {
    header: "Order No",
    key: "orderNumber",
    render: (record) => (
      <span className="font-semibold text-slate-900">
        {record.orderNumber || `#${record.id}`}
      </span>
    ),
  },
  {
    header: "Service Request",
    key: "serviceRequestId",
    render: (record) => (
      <span className="text-slate-600">
        {record.serviceRequestId ? `#${record.serviceRequestId}` : "—"}
      </span>
    ),
  },
  {
    header: "Technician ID",
    key: "assignedTechnicianId",
    render: (record) => record.assignedTechnicianId || "—",
  },
  {
    header: "Schedule",
    key: "scheduledDate",
    render: (record) => record.scheduledDate ? `${record.scheduledDate} ${record.scheduledTime || ""}` : "—",
  },
  {
    header: "Status",
    key: "status",
    render: (record) => {
      let color: any = "slate";
      if (record.status === "RESOLVED") color = "emerald";
      else if (record.status === "IN_PROGRESS") color = "blue";
      else if (record.status === "WAITING_PARTS") color = "amber";
      
      return (
        <Badge variant={color} size="sm">
          {record.status?.replace(/_/g, " ")}
        </Badge>
      );
    },
  },
  {
    header: "QC Status",
    key: "qcStatus",
    render: (record) => {
      let color: any = "slate";
      if (record.qcStatus === "PASSED") color = "emerald";
      else if (record.qcStatus === "FAILED") color = "red";
      else if (record.qcStatus === "PENDING") color = "amber";
      
      return (
        <Badge variant={color} size="sm">
          {record.qcStatus}
        </Badge>
      );
    },
  },
];

export default function ServiceOrdersPage() {
  const router = useRouter();
  const [data, setData] = useState<ServiceOrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const itemsPerPage = 10;

  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      try {
        setLoading(true);
        setError("");

        const result = await searchServiceOrders({
          page: currentPage,
          limit: itemsPerPage,
          search: searchTerm,
        });

        if (!cancelled) {
          setData(result.data);
          setTotalItems(result.total);
        }
      } catch (err) {
        if (!cancelled) {
          setData([]);
          setTotalItems(0);
          setError(err instanceof Error ? err.message : "Failed to load service orders");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadData();

    return () => {
      cancelled = true;
    };
  }, [currentPage, searchTerm]);

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-slate-200 bg-white px-8 py-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Service Orders</h1>
          <p className="mt-1 text-sm text-slate-500">Manage all execution orders and dispatch schedules.</p>
        </div>
        <button
          type="button"
          onClick={() => router.push("/service-crm/serviceorders/new")}
          className="flex items-center gap-2 rounded-lg bg-accent-blue px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-blue-700 hover:shadow"
        >
          <Plus size={18} />
          Create Order
        </button>
      </div>

      <div className="flex-1 overflow-auto bg-slate-50/50 p-8">
        {error && (
          <div className="mb-6 rounded-xl border border-red-100 bg-red-50 p-4 text-sm font-medium text-red-600">
            {error}
          </div>
        )}

        <div className="mb-6 max-w-md">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input
              type="text"
              placeholder="Search by order number..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/10"
            />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
          <DataTable
            columns={columns}
            data={data}
            isLoading={loading}
            currentPage={currentPage}
            totalPages={Math.max(1, Math.ceil(totalItems / itemsPerPage))}
            onPageChange={setCurrentPage}
            totalItems={totalItems}
            itemsPerPage={itemsPerPage}
            onRowClick={(record) => router.push(`/service-crm/serviceorders/${record.id}`)}
          />
        </div>
      </div>
    </div>
  );
}
