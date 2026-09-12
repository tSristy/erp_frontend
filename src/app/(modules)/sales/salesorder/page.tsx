"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Filter, Plus, Search, X } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import type { SalesOrderRecord } from "@/types/sales/sales-order";
import { deleteSalesOrder, fetchSalesOrders } from "@/services/sales/sales-order-service";

const columns: Column<SalesOrderRecord>[] = [
  {
    header: "Order No",
    key: "orderNo",
    render: (record) => (
      <div className="flex flex-col">
        <span className="font-semibold leading-tight text-slate-900">{formatValue(record.orderNo)}</span>
        <span className="text-[11px] text-slate-500">{formatValue(record.orderDate)}</span>
      </div>
    ),
  },
  {
    header: "Customer",
    key: "customer",
    render: (record) => <span className="text-slate-500">{formatValue(record.customer)}</span>,
  },
  {
    header: "Order Type",
    key: "orderType",
    render: (record) => <span className="text-slate-500">{formatValue(record.orderType)}</span>,
  },
  {
    header: "Reference Order",
    key: "referenceOrder",
    render: (record) => (
      <span className="text-slate-500">
        {String(record.orderType).toUpperCase() === "RETURN"
          ? formatValue(record.referenceOrder || record.referenceOrderId)
          : "—"}
      </span>
    ),
  },
  {
    header: "Warehouse",
    key: "warehouse",
    render: (record) => <span className="text-slate-500">{formatValue(record.warehouse)}</span>,
  },
  {
    header: "Status",
    key: "status",
    render: (record) => <Badge variant={getStatusVariant(String(record.status))}>{formatValue(record.status)}</Badge>,
  },
  {
    header: "Total",
    key: "totalAmount",
    render: (record) => <span className="font-semibold text-slate-700">{formatCurrency(record.totalAmount)}</span>,
  },
];

function formatValue(value: string | number | boolean | undefined) {
  if (typeof value === "boolean") return value ? "Yes" : "No";
  return String(value ?? "—").replaceAll("_", " ");
}

function formatCurrency(value: number | undefined) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "BDT", maximumFractionDigits: 0 }).format(value ?? 0);
}

function getStatusVariant(status: string) {
  if (["ACCEPTED", "CONFIRMED", "SHIPPED", "DELIVERED", "POSTED", "PAID"].includes(status)) return "success";
  if (["SENT", "DRAFT"].includes(status)) return "blue";
  if (["EXPIRED", "REJECTED", "CANCELLED"].includes(status)) return "error";
  return "neutral";
}

export default function OrderPage() {
  const router = useRouter();
  const [data, setData] = useState<SalesOrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const itemsPerPage = 10;
  const permissions = ["sales-create", "sales-edit", "sales-view", "sales-delete"];
  const canCreate = permissions.includes("sales-create");
  const canEdit = permissions.includes("sales-edit");
  const canDelete = permissions.includes("sales-delete");

  useEffect(() => {
    let cancelled = false;

    async function loadRecords() {
      try {
        setLoading(true);
        setErrorMessage("");
        const result = await fetchSalesOrders({ page: currentPage, limit: itemsPerPage, search: searchTerm });
        if (!cancelled) {
          setData(result.data);
          setTotalItems(result.total);
        }
      } catch (error) {
        console.error(error);
        if (!cancelled) {
          setData([]);
          setTotalItems(0);
          setErrorMessage(error instanceof Error ? error.message : "Failed to fetch sales orders.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadRecords();

    return () => {
      cancelled = true;
    };
  }, [currentPage, searchTerm, reloadKey]);

  const goToNew = () => {
    router.push("/sales/salesorder/new");
  };

  const goToEdit = (id: number) => {
    router.push(`/sales/salesorder/${id}`);
  };

  const goToView = (id: number) => {
    router.push(`/sales/salesorder/${id}?mode=view`);
  };

  const handleDelete = async (record: SalesOrderRecord) => {
    const confirmed = window.confirm(`Delete sales order ${record.orderNo || record.id}?`);
    if (!confirmed) return;

    try {
      setErrorMessage("");
      await deleteSalesOrder(record.id);
      setReloadKey((previous) => previous + 1);
    } catch (error) {
      console.error(error);
      setErrorMessage(error instanceof Error ? error.message : "Failed to delete sales order.");
    }
  };

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Sales Orders</h1>
          <p className="text-xs font-medium text-slate-500">Manage standard and return sales orders with backend-confirmed order lines.</p>
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={goToNew}
            className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700 hover:cursor-pointer"
                      >
                        <Plus size={16} strokeWidth={3} />
                        Create new
          </button>
        )}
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
          placeholder="Search sales orders..."
          className="w-full max-w-lg rounded-xl border border-slate-200 bg-white py-2.5 pl-12 pr-4 text-sm shadow-sm outline-none transition-all focus:border-accent-blue"
        />
      </div>

      <div className="mb-8 flex items-center gap-2">
        <button className="rounded-lg border border-slate-200 p-2 text-slate-500 transition-colors hover:bg-slate-50">
          <Filter size={18} />
        </button>
        <div className="flex items-center gap-2 rounded-full bg-accent-blue px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-white">
          Active <X size={14} className="cursor-pointer" />
        </div>
        {["Status", "Customer"].map((filter) => (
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
            Synchronizing with server...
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
          onEdit={canEdit ? (record) => goToEdit(record.id) : undefined}
          onDelete={canDelete ? handleDelete : undefined}
          onView={(record) => goToView(record.id)}
          onPrint={(record) => window.open(`/print/sales/order/${record.id}`, '_blank')}
        />
      )}
    </div>
  );
}
