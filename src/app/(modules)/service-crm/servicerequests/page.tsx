"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search, FileText, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import type { ServiceRequestRecord } from "@/types/service-crm/service-request";
import { searchServiceRequests, deleteServiceRequest, generateServiceRequestBill } from "@/services/service-crm/service-request-service";

export default function ServiceRequestsPage() {
  const router = useRouter();
  const [data, setData] = useState<ServiceRequestRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [billingId, setBillingId] = useState<string | null>(null);
  const itemsPerPage = 10;

  async function handleGenerateBill(record: ServiceRequestRecord) {
    if (billingId !== null) return;
    setBillingId(String(record.id));
    setError("");
    try {
      const invoice = await generateServiceRequestBill(record.id);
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

  const columns = useMemo<Column<ServiceRequestRecord>[]>(() => [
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
      header: "Customer",
      key: "customer",
      render: (record) => (
        <span className="font-semibold text-slate-800">
          {record.customer?.name || record.customerName || (record.customerId ? `Customer #${record.customerId}` : "—")}
        </span>
      ),
    },
    {
      header: "Asset / Vehicle",
      key: "product",
      render: (record) => (
        <div>
          <div className="font-semibold text-slate-900">
            {record.product?.name || record.productName || record.registeredProduct?.productName || (record.productId ? `Product #${record.productId}` : record.registeredProductId ? `Reg Product #${record.registeredProductId}` : "—")}
          </div>
          {(record.registrationNumber || record.odometerReading != null) && (
            <div className="text-xs font-medium text-blue-600">
              {record.registrationNumber ? `Plate: ${record.registrationNumber}` : ""}
              {record.registrationNumber && record.odometerReading != null ? " · " : ""}
              {record.odometerReading != null ? `${Number(record.odometerReading).toLocaleString()} km` : ""}
            </div>
          )}
          {(record.variantSku || record.variant?.sku || record.variantId || record.variant?.id) && (
            <div className="text-xs text-slate-500">
              Variant: {record.variantSku || record.variant?.sku || `Variant #${record.variantId ?? record.variant?.id}`}
            </div>
          )}
        </div>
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
            record.status === "CLOSED" ||
            record.status === "RESOLVED" ||
            record.status === "DELIVERED" ||
            record.status === "READY_FOR_DELIVERY"
              ? "success"
              : record.status === "WAITING_PARTS" ||
                  record.status === "WAITING_APPROVAL" ||
                  record.status === "PENDING_ESTIMATE"
                ? "warning"
                : record.status === "CANCELLED"
                  ? "error"
                  : "blue"
          }
        >
          {record.status?.replace(/_/g, " ") || "—"}
        </Badge>
      ),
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
  ], [billingId, router]);

  useEffect(() => {
    let cancelled = false;

    async function loadRecords() {
      try {
        setLoading(true);
        setError("");

        const result = await searchServiceRequests({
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
          setError(
            err instanceof Error
              ? err.message
              : "Failed to fetch records.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadRecords();

    return () => {
      cancelled = true;
    };
  }, [currentPage, searchTerm, reloadKey]);

  async function handleDelete(record: { id: string | number }) {
    if (deletingId !== null || !window.confirm("Delete this service request? This action cannot be undone.")) {
      return;
    }

    setDeletingId(String(record.id));
    setError("");
    try {
      await deleteServiceRequest(record.id);
      // A new GET is the source of truth; never hide failures or remove only locally.
      if (data.length === 1 && currentPage > 1) {
        setCurrentPage((previous) => previous - 1);
      }
      setReloadKey((previous) => previous + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete service request.");
    } finally {
      setDeletingId(null);
    }
  }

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
          data={data}
          currentPage={currentPage}
          totalPages={Math.max(1, Math.ceil(totalItems / itemsPerPage))}
          onPageChange={setCurrentPage}
          totalItems={totalItems}
          itemsPerPage={itemsPerPage}
          onEdit={(record) => router.push(`/service-crm/servicerequests/${record.id}`)}
          onView={(record) => router.push(`/service-crm/servicerequests/${record.id}/view`)}
          onDelete={(record) => void handleDelete(record)}
          showDeleteIcon
        />
      )}
    </div>
  );
}
