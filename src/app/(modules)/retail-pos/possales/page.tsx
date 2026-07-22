"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Filter, Plus, Search, X } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import type { RetailTransactionFormData } from "@/types/retail-pos/retail";
import { getMockTransactions, retailSelectOptions } from "@/services/retail-pos/retail-service";

const columns: Column<RetailTransactionFormData>[] = [
  {
    header: "Transaction No",
    key: "transactionNo",
    render: (record) => (
      <div className="flex flex-col">
        <span className="font-semibold leading-tight text-slate-900">{formatValue(record.transactionNo)}</span>
        <span className="text-[11px] text-slate-500">{formatValue(record.transactionDate)}</span>
      </div>
    ),
  },
  {
    header: "Customer",
    key: "customer",
    render: (record) => {
      const customerName = retailSelectOptions.customers.find(c => c.value === record.customer)?.label || record.customer;
      const walkInInfo = record.walkInCustomerName ? ` (${record.walkInCustomerName})` : "";
      return <span className="text-slate-500">{formatValue(customerName === "Walk-in Customer" ? customerName + walkInInfo : customerName)}</span>;
    },
  },
  {
    header: "Warehouse",
    key: "warehouse",
    render: (record) => {
      const warehouseName = retailSelectOptions.warehouses.find(w => w.value === record.warehouse)?.label || record.warehouse;
      return <span className="text-slate-500">{formatValue(warehouseName)}</span>;
    },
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
  if (status === "COMPLETED") return "success";
  if (status === "PENDING") return "blue";
  if (status === "VOIDED") return "error";
  return "neutral";
}

export default function PosSalesPage() {
  const router = useRouter();
  const [data, setData] = useState<RetailTransactionFormData[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const itemsPerPage = 10;
  // Temporary mock permissions
  const canCreate = true;
  const canEdit = true;
  const canDelete = true;

  useEffect(() => {
    setTimeout(() => {
      const allData = getMockTransactions();
      setData(allData);
      setTotalItems(allData.length);
      setLoading(false);
    }, 200);
  }, [currentPage, searchTerm]);

  const goToManage = (mode: "create" | "edit" | "view", id?: number) => {
    const params = new URLSearchParams({ mode });
    if (id) params.set("id", String(id));
    router.push("/retail-pos/possales/manage?" + params.toString());
  };

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">POS Sales</h1>
          <p className="text-xs font-medium text-slate-500">Manage retail sales transactions.</p>
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={() => goToManage("create")}
            className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700"
          >
            <Plus size={16} strokeWidth={3} />
            New POS Sale
          </button>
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
          placeholder="Search POS transactions..."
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
