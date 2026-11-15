"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search, FileText, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import type { ServiceOrderRecord } from "@/types/service-crm/service-order";
import { searchServiceOrders, deleteServiceOrder, generateServiceOrderBill } from "@/services/service-crm/service-order-service";
import { fetchEmployeeOptions } from "@/services/hr/employee-service";

export default function ServiceOrdersPage() {
  const router = useRouter();
  const [data, setData] = useState<ServiceOrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [employeeMap, setEmployeeMap] = useState<Record<string, string>>({});
  const [reloadKey, setReloadKey] = useState(0);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [billingId, setBillingId] = useState<string | null>(null);
  const itemsPerPage = 10;

  async function handleGenerateBill(record: ServiceOrderRecord) {
    if (billingId !== null) return;
    setBillingId(String(record.id));
    setError("");
    try {
      const invoice = await generateServiceOrderBill(record.id);
      if (invoice?.id) {
        router.push(`/sales/sales-invoice/${invoice.id}?mode=edit`);
      } else {
        setReloadKey((prev) => prev + 1);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate customer bill.");
    } finally {
      setBillingId(null);
    }
  }

  useEffect(() => {
    fetchEmployeeOptions()
      .then((opts) => {
        const map: Record<string, string> = {};
        opts.forEach((o) => {
          map[o.value] = o.label;
        });
        setEmployeeMap(map);
      })
      .catch(console.error);
  }, []);

  const columns = useMemo<Column<ServiceOrderRecord>[]>(() => [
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
          {record.serviceRequestNumber || (record.serviceRequestId ? `#${record.serviceRequestId}` : "—")}
        </span>
      ),
    },
    {
      header: "Technician",
      key: "assignedTechnicianId",
      render: (record) => (
        <span className="text-slate-700">
          {record.assignedTechnicianId
            ? employeeMap[String(record.assignedTechnicianId)] || `Emp #${record.assignedTechnicianId}`
            : "—"}
        </span>
      ),
    },
    {
      header: "Schedule / Bay",
      key: "scheduledDate",
      render: (record) => (
        <div>
          <div className="text-slate-800">
            {record.scheduledDate ? `${record.scheduledDate} ${record.scheduledTime || ""}` : "—"}
          </div>
          {(record.serviceBay || record.odometerReading != null) && (
            <div className="text-xs text-slate-500">
              {record.serviceBay ? `Bay: ${record.serviceBay}` : ""}
              {record.serviceBay && record.odometerReading != null ? " · " : ""}
              {record.odometerReading != null ? `${Number(record.odometerReading).toLocaleString()} km` : ""}
            </div>
          )}
        </div>
      ),
    },
    {
      header: "Status",
      key: "status",
      render: (record) => {
        let color: "neutral" | "success" | "blue" | "warning" = "neutral";
        if (record.status === "RESOLVED") color = "success";
        else if (record.status === "IN_PROGRESS" || record.status === "DIAGNOSED") color = "blue";
        else if (record.status === "WAITING_PARTS") color = "warning";
        
        return (
          <Badge variant={color}>
            {record.status?.replace(/_/g, " ")}
          </Badge>
        );
      },
    },
    {
      header: "QC Status",
      key: "qcStatus",
      render: (record) => {
        let color: "neutral" | "success" | "error" | "warning" = "neutral";
        if (record.qcStatus === "PASSED") color = "success";
        else if (record.qcStatus === "FAILED") color = "error";
        else if (record.qcStatus === "PENDING") color = "warning";
        
        return (
          <Badge variant={color}>
            {record.qcStatus}
          </Badge>
        );
      },
    },
    {
      header: "Customer Bill",
      key: "salesInvoiceNo",
      render: (record) => {
        if (record.salesInvoiceId) {
          return (
            <button
              type="button"
              onClick={() => router.push(`/sales/sales-invoice/${record.salesInvoiceId}?mode=edit`)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
            >
              <FileText size={13} />
              {record.salesInvoiceNo || `INV #${record.salesInvoiceId}`}
            </button>
          );
        }
        return (
          <button
            type="button"
            disabled={billingId === String(record.id)}
            onClick={() => void handleGenerateBill(record)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-bold text-accent-blue hover:bg-blue-100 disabled:opacity-60"
          >
            {billingId === String(record.id) ? (
              <Loader2 size={13} className="animate-spin" />
            ) : (
              <FileText size={13} />
            )}
            Generate Bill
          </button>
        );
      },
    },
  ], [employeeMap, billingId, router]);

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
  }, [currentPage, searchTerm, reloadKey]);

  async function handleDelete(record: { id: string | number }) {
    if (deletingId !== null || !window.confirm("Delete this service order? This action cannot be undone.")) {
      return;
    }

    setDeletingId(String(record.id));
    setError("");
    try {
      await deleteServiceOrder(record.id);
      // A new GET is the source of truth; never hide failures or remove only locally.
      if (data.length === 1 && currentPage > 1) {
        setCurrentPage((previous) => previous - 1);
      }
      setReloadKey((previous) => previous + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete service order.");
    } finally {
      setDeletingId(null);
    }
  }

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

        {loading ? (
          <div className="rounded-2xl border border-slate-100 bg-white px-6 py-20 text-center text-sm text-slate-400 shadow-sm">
            Loading service orders...
          </div>
        ) : (
          <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
            <DataTable
              columns={columns}
              data={data}
              currentPage={currentPage}
              totalPages={Math.max(1, Math.ceil(totalItems / itemsPerPage))}
              onPageChange={setCurrentPage}
              totalItems={totalItems}
              itemsPerPage={itemsPerPage}
              onEdit={(record: ServiceOrderRecord) => router.push(`/service-crm/serviceorders/${record.id}`)}
              onView={(record) => router.push(`/service-crm/serviceorders/${record.id}/view`)}
              onDelete={(record) => void handleDelete(record)}
              showDeleteIcon
            />
          </div>
        )}
      </div>
    </div>
  );
}
