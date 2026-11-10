"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import ListToolbar from "@/components/ui/ListToolbar";
import { DataTable, type Column } from "@/components/ui/DataTable";
import type { RetailTransactionRecord } from "@/types/retail-pos/retail-transaction";
import {
  deleteRetailReturn,
  fetchRetailReturns,
} from "@/services/retail-pos/retail-transaction-service";

const columns: Column<RetailTransactionRecord>[] = [
  {
    header: "Return No",
    key: "transactionNo",
    render: (record) => (
      <div className="flex flex-col">
        <span className="font-semibold leading-tight text-slate-900">
          {formatValue(record.transactionNo)}
        </span>
        <span className="text-[11px] text-slate-500">
          {formatDate(record.transactionDate)}
        </span>
      </div>
    ),
  },
  {
    header: "Reference Sale",
    key: "referenceTransactionNo",
    render: (record) => (
      <div className="flex flex-col">
        <span className="font-mono text-xs font-semibold text-accent-blue">
          {formatValue(record.referenceTransactionNo)}
        </span>
        {record.referenceTransactionId && (
          <span className="text-[11px] text-slate-500">
            Sale ID {record.referenceTransactionId}
          </span>
        )}
      </div>
    ),
  },
  {
    header: "Customer",
    key: "customerName",
    render: (record) => (
      <span className="text-slate-600">{formatValue(record.customerName)}</span>
    ),
  },
  {
    header: "Warehouse",
    key: "warehouseName",
    render: (record) => (
      <span className="text-slate-600">{formatValue(record.warehouseName)}</span>
    ),
  },
  {
    header: "Items",
    key: "itemCount",
    render: (record) => (
      <span className="font-semibold text-slate-700">{record.itemCount}</span>
    ),
  },
  {
    header: "Return Qty",
    key: "returnQty",
    render: (record) => (
      <span className="font-semibold text-slate-700">
        {formatQuantity(record.returnQty)}
      </span>
    ),
  },
  {
    header: "Created By",
    key: "createdBy",
    render: (record) => (
      <span className="text-slate-600">{formatValue(record.createdBy)}</span>
    ),
  },
  {
    header: "Status",
    key: "status",
    render: (record) => (
      <Badge variant={getStatusVariant(String(record.status))}>
        {formatValue(record.status)}
      </Badge>
    ),
  },
  {
    header: "Refunded",
    key: "paidAmount",
    render: (record) => (
      <span className="text-slate-600">{formatCurrency(record.paidAmount)}</span>
    ),
  },
  {
    header: "Return Total",
    key: "totalAmount",
    render: (record) => (
      <span className="font-semibold text-red-600">
        {formatCurrency(record.totalAmount)}
      </span>
    ),
  },
];

function formatValue(value: string | number | boolean | undefined) {
  if (typeof value === "boolean") return value ? "Yes" : "No";
  return String(value ?? "—").replaceAll("_", " ");
}

function formatDate(value: string) {
  if (!value) return "—";
  return value.includes("T") ? value.slice(0, 10) : value;
}

function formatCurrency(value: number | undefined) {
  return new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value ?? 0);
}

function formatQuantity(value: number | undefined) {
  const numeric = Number(value ?? 0);
  return Number.isInteger(numeric)
    ? String(numeric)
    : numeric.toLocaleString("en-BD", { maximumFractionDigits: 6 });
}

function getStatusVariant(status: string) {
  if (["COMPLETED", "POSTED", "REFUNDED"].includes(status)) return "success";
  if (["PENDING", "DRAFT"].includes(status)) return "blue";
  if (["VOIDED", "CANCELLED", "FAILED"].includes(status)) return "error";
  return "neutral";
}

export default function PosReturnPage() {
  const router = useRouter();
  const [data, setData] = useState<RetailTransactionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");
  const [filterValues, setFilterValues] = useState<Record<string, string>>({});
  const [reloadKey, setReloadKey] = useState(0);

  const itemsPerPage = 10;
  const permissions = [
    "retail-pos-create",
    "retail-pos-edit",
    "retail-pos-view",
    "retail-pos-delete",
  ];
  const canCreate = permissions.includes("retail-pos-create");
  const canEdit = permissions.includes("retail-pos-edit");
  const canDelete = permissions.includes("retail-pos-delete");

  useEffect(() => {
    let cancelled = false;

    async function loadRecords() {
      try {
        setLoading(true);
        setErrorMessage("");
        const result = await fetchRetailReturns({
          page: currentPage,
          limit: itemsPerPage,
          search: searchTerm,
        });

        if (!cancelled) {
          setData(result.data);
          setTotalItems(result.total);
        }
      } catch (error) {
        console.error(error);
        if (!cancelled) {
          setData([]);
          setTotalItems(0);
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Failed to fetch POS Return transactions.",
          );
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

  async function handleDelete(record: RetailTransactionRecord) {
    const confirmed = window.confirm(
      `Delete POS Return ${record.transactionNo || record.id}?`,
    );
    if (!confirmed) return;

    try {
      setErrorMessage("");
      await deleteRetailReturn(record.id);
      setReloadKey((previous) => previous + 1);
    } catch (error) {
      console.error(error);
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to delete POS Return.",
      );
    }
  }

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            POS Returns
          </h1>
          <p className="text-xs font-medium text-slate-500">
            Create and manage retail returns against completed POS Sales transactions.
          </p>
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={() => router.push("/retail-pos/posreturn/new")}
            className="flex items-center gap-2 rounded-lg bg-red-600 px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-red-600/10 transition-all hover:bg-red-700"
          >
            <Plus size={16} strokeWidth={3} />
            New POS Return
          </button>
        )}
      </div>

      {errorMessage && (
        <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
          {errorMessage}
        </div>
      )}

      

      <ListToolbar
        searchValue={searchTerm}
        onSearchChange={(value) => {
          setSearchTerm(value);
          setCurrentPage(1);
        }}
        searchPlaceholder="Search returns..."
        records={data}
        filterValues={filterValues}
        onFilterChange={setFilterValues}
      />

      {loading ? (
        <div className="py-5">
          <div className="z-50 h-1 w-full overflow-hidden bg-gray-200">
            <div className="h-full animate-linear-loading bg-red-100" />
          </div>
          <div className="animate-pulse py-20 text-center text-sm text-slate-400">
            Synchronizing POS Returns with the backend...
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
          onEdit={
            canEdit
              ? (record) => router.push(`/retail-pos/posreturn/${record.id}`)
              : undefined
          }
          onDelete={canDelete ? handleDelete : undefined}
          onView={(record) =>
            router.push(`/retail-pos/posreturn/${record.id}?mode=view`)
          }
          onPrint={(record) =>
            window.open(`/print/pos/return/${record.id}`, "_blank")
          }
        />
      )}
    </div>
  );
}
