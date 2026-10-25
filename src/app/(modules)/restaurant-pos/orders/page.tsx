"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Filter, Plus, Search, User, Users, X } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import ListToolbar from "@/components/ui/ListToolbar";
import { DataTable, type Column } from "@/components/ui/DataTable";
import type { RestaurantOrderFormData } from "@/types/restaurant-pos/restaurant";
import { api } from "@/utils/api.service";
import { buildDedicatedSearchRequest } from "@/utils/dedicated-search";

const BASE_PATH = "/api/v1/pos/restaurant/orders";

const columns: Column<RestaurantOrderFormData>[] = [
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
    header: "Type",
    key: "orderType",
    render: (record) => (
      <div className="flex flex-col">
        <span className="font-semibold text-slate-700">{formatValue(record.orderType)}</span>
        {record.orderType === "PRE_ORDER" && record.eventDateTime && (
          <span className="text-[11px] text-accent-blue">{formatValue(record.eventDateTime)}</span>
        )}
      </div>
    ),
  },
  {
    header: "Table / Customer",
    key: "customer",
    render: (record) => {
      const custName = (record as any).customerName || record.customer;
      const isWalkIn = !custName || custName === "Walk-in" || custName === "Walk-in Customer";
      const walkInLabel = record.walkInCustomerName
        ? `${record.walkInCustomerName}${record.walkInCustomerPhone ? ` (${record.walkInCustomerPhone})` : ""}`
        : "Walk-in Customer";
      return (
        <div className="flex flex-col gap-0.5">
          <span className="text-slate-800 font-semibold text-xs">
            {record.tableNumber ? `Table ${record.tableNumber}` : "No Table"}
          </span>
          <span className={`inline-flex items-center gap-1 text-[11px] font-medium ${isWalkIn ? "text-slate-500" : "text-blue-600 font-semibold"}`}>
            {isWalkIn ? (
              <>
                <Users size={12} className="text-slate-400 shrink-0" /> {walkInLabel}
              </>
            ) : (
              <>
                <User size={12} className="text-blue-500 shrink-0" /> {custName}
              </>
            )}
          </span>
        </div>
      );
    },
  },
  {
    header: "Status",
    key: "status",
    render: (record) => <Badge variant={getStatusVariant(String(record.status))}>{formatValue(record.status)}</Badge>,
  },
  {
    header: "Advance / Paid",
    key: "payments",
    render: (record) => {
      const paid = Array.isArray(record.payments)
        ? record.payments.reduce((sum, p) => sum + Number(p.amount || 0), 0)
        : record.status === "PAID"
        ? Number(record.totalAmount || 0)
        : 0;
      return (
        <span className={`font-semibold ${paid > 0 ? "text-emerald-600" : "text-slate-400"}`}>
          {formatCurrency(paid)}
        </span>
      );
    },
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
  const num = Math.round(Number(value || 0));
  return `৳${num}`;
}

function getStatusVariant(status: string) {
  if (["PAID", "BILLED", "SERVED"].includes(status)) return "success";
  if (["NEW", "KOT_SENT"].includes(status)) return "blue";
  if (status === "CANCELLED") return "error";
  return "neutral";
}

export default function RestaurantOrdersPage() {
  const router = useRouter();
  const [data, setData] = useState<RestaurantOrderFormData[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [customerFilter, setCustomerFilter] = useState<"ALL" | "WALK_IN" | "REGISTERED">("ALL");

  const itemsPerPage = 10;
  const canCreate = true;
  const canEdit = true;
  const canDelete = true;

  useEffect(() => {
    const fetchOrders = async () => {
      setLoading(true);
      try {
        const request = buildDedicatedSearchRequest(
          BASE_PATH,
          {
            page: currentPage,
            limit: itemsPerPage,
            search: searchTerm,
          },
          currentPage,
        );
        const response = await api.get(request.endpoint, {
          params: request.params,
        });

        if (response.success) {
          const payload = response.data as
            | { content?: RestaurantOrderFormData[]; data?: RestaurantOrderFormData[]; totalElements?: number }
            | RestaurantOrderFormData[];
          const records = Array.isArray(payload)
            ? payload
            : payload?.content || payload?.data || [];

          setData(records);
          setTotalItems(
            Array.isArray(payload)
              ? payload.length
              : payload?.totalElements ?? records.length,
          );
        }
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchOrders();
  }, [currentPage, itemsPerPage, searchTerm]);

  const goToManage = (mode: "create" | "edit" | "view", id?: number | string) => {
    const params = new URLSearchParams({ mode });
    if (id !== undefined && id !== null) params.set("id", String(id));
    router.push("/restaurant-pos/orders/manage?" + params.toString());
  };

  const displayedData = React.useMemo(() => {
    if (customerFilter === "WALK_IN") {
      return data.filter((r: any) => {
        const c = r.customerName || r.customer;
        return !c || c === "Walk-in" || c === "Walk-in Customer";
      });
    }
    if (customerFilter === "REGISTERED") {
      return data.filter((r: any) => {
        const c = r.customerName || r.customer;
        return c && c !== "Walk-in" && c !== "Walk-in Customer";
      });
    }
    return data;
  }, [data, customerFilter]);

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Restaurant Orders</h1>
          <p className="text-xs font-medium text-slate-500">Manage dining, takeaway, and pre-orders.</p>
        </div>

        {canCreate && (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => router.push("/restaurant-pos/orders/merge")}
              className="flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2 text-xs font-bold uppercase text-white shadow-sm transition-all hover:bg-indigo-700"
            >
              Merge Tables
            </button>
            <button
              type="button"
              onClick={() => router.push("/restaurant-pos/orders/split")}
              className="flex items-center gap-2 rounded-lg bg-orange-500 px-5 py-2 text-xs font-bold uppercase text-white shadow-sm transition-all hover:bg-orange-600"
            >
              Split Bill
            </button>
            <button
              type="button"
              onClick={() => goToManage("create")}
              className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700"
            >
              <Plus size={16} strokeWidth={3} />
              New Order
            </button>
          </div>
        )}
      </div>

      {/* Customer Filter Tabs */}
      <div className="mb-6 flex items-center gap-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1">Customer:</span>
        {(
          [
            { key: "ALL", label: "All Customers" },
            { key: "WALK_IN", label: "Walk-in Only" },
            { key: "REGISTERED", label: "Fixed Customers (DB)" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setCustomerFilter(tab.key)}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all ${
              customerFilter === tab.key
                ? "bg-slate-900 text-white shadow-sm"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-5">
          <div className="z-50 h-1 w-full overflow-hidden bg-gray-200">
            <div className="h-full animate-linear-loading bg-blue-100" />
          </div>
        </div>
      ) : (
        <DataTable
          columns={columns as any}
          data={displayedData as any}
          currentPage={currentPage}
          totalPages={Math.max(1, Math.ceil(totalItems / itemsPerPage))}
          onPageChange={setCurrentPage}
          totalItems={totalItems}
          itemsPerPage={itemsPerPage}
          onEdit={canEdit ? (record: any) => goToManage("edit", record.id) : undefined}
          onDelete={canDelete ? (record: any) => console.log("Delete", record) : undefined}
          onView={(record: any) => goToManage("view", record.id)}
        />
      )}
    </div>
  );
}
