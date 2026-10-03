"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Filter, Plus, Search, X } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import ListToolbar from "@/components/ui/ListToolbar";
import { DataTable, type Column } from "@/components/ui/DataTable";
import type { RestaurantOrderFormData } from "@/types/restaurant-pos/restaurant";
import { api } from "@/utils/api.service";

const columns: Column<RestaurantOrderFormData>[] = [
  {
    header: "Refund No",
    key: "orderNo",
    render: (record) => (
      <div className="flex flex-col">
        <span className="font-semibold leading-tight text-slate-900">{formatValue(record.orderNo)}</span>
        <span className="text-[11px] text-slate-500">{formatValue(record.orderDate)}</span>
      </div>
    ),
  },
  {
    header: "Ref Order",
    key: "referenceOrderId",
    render: (record) => <span className="font-mono text-xs font-semibold text-accent-blue">{formatValue(record.referenceOrderId)}</span>,
  },
  {
    header: "Type",
    key: "orderType",
    render: (record) => <span className="text-slate-500">{formatValue(record.orderType)}</span>,
  },
  {
    header: "Status",
    key: "status",
    render: (record) => <Badge variant={getStatusVariant(String(record.status))}>{formatValue(record.status)}</Badge>,
  },
  {
    header: "Refund Amount",
    key: "totalAmount",
    render: (record) => <span className="font-semibold text-red-600">-{formatCurrency(record.totalAmount)}</span>,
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
  if (status === "PAID") return "success";
  if (status === "NEW") return "blue";
  if (status === "CANCELLED") return "error";
  return "neutral";
}

export default function RestaurantReturnsPage() {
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
    const fetchReturns = async () => {
      setLoading(true);
      try {
        const response = await api.get("/api/v1/pos/restaurant/orders/returns");
        if (response.success) {
          const allReturns = response.data || [];
          const filtered = searchTerm 
            ? allReturns.filter((o: any) => o.orderNo?.toLowerCase().includes(searchTerm.toLowerCase()))
            : allReturns;
          setData(filtered);
          setTotalItems(filtered.length);
        }
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchReturns();
  }, [currentPage, searchTerm]);

  const goToManage = (mode: "create" | "edit" | "view", id?: number) => {
    const params = new URLSearchParams({ mode });
    if (id) params.set("id", String(id));
    router.push("/restaurant-pos/returns/manage?" + params.toString());
  };

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Restaurant Returns (Refunds)</h1>
          <p className="text-xs font-medium text-slate-500">Manage restaurant order refunds and voids.</p>
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={() => goToManage("create")}
            className="flex items-center gap-2 rounded-lg bg-red-600 px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-red-600/10 transition-all hover:bg-red-700"
          >
            <Plus size={16} strokeWidth={3} />
            New Refund
          </button>
        )}
      </div>

      

            <ListToolbar
        searchValue={searchTerm}
        onSearchChange={(value) => {
          setSearchTerm(value);
          setCurrentPage(1);
        }}
        searchPlaceholder="Search refunds..."
        records={data}
      />

      {loading ? (
        <div className="py-5"><div className="z-50 h-1 w-full bg-gray-200"><div className="h-full bg-red-100" /></div></div>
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
