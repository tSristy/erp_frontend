"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Filter, Plus, Search, X } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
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
    header: "Table/Customer",
    key: "customer",
    render: (record) => (
      <div className="flex flex-col">
        <span className="text-slate-700 font-medium">{record.tableNumber ? `Table ${record.tableNumber}` : "No Table"}</span>
        <span className="text-[11px] text-slate-500">{formatValue(record.customer || "Walk-in")}</span>
      </div>
    ),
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
  }, [currentPage, searchTerm]);

  const goToManage = (mode: "create" | "edit" | "view", id?: number) => {
    const params = new URLSearchParams({ mode });
    if (id) params.set("id", String(id));
    router.push("/restaurant-pos/orders/manage?" + params.toString());
  };

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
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

      <div className="relative mb-6">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
        <input
          type="text"
          value={searchTerm}
          onChange={(event) => {
            setSearchTerm(event.target.value);
            setCurrentPage(1);
          }}
          placeholder="Search restaurant orders..."
          className="w-full max-w-lg rounded-xl border border-slate-200 bg-white py-2.5 pl-12 pr-4 text-sm shadow-sm outline-none transition-all focus:border-accent-blue"
        />
      </div>

      {loading ? (
        <div className="py-5">
          <div className="z-50 h-1 w-full overflow-hidden bg-gray-200">
            <div className="h-full animate-linear-loading bg-blue-100" />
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
          onEdit={canEdit ? (record) => goToManage("edit", record.id) : undefined}
          onDelete={canDelete ? (record) => console.log("Delete", record) : undefined}
          onView={(record) => goToManage("view", record.id)}
        />
      )}
    </div>
  );
}
