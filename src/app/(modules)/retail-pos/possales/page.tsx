"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import ListToolbar from "@/components/ui/ListToolbar";
import { DataTable, type Column } from "@/components/ui/DataTable";
import type { RetailTransactionRecord } from "@/types/retail-pos/retail-transaction";
import {
  deleteRetailTransaction,
  fetchRetailSales,
} from "@/services/retail-pos/retail-transaction-service";

const columns: Column<RetailTransactionRecord>[] = [
  {
    header: "Transaction No",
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
    header: "Status",
    key: "status",
    render: (record) => (
      <Badge variant={getStatusVariant(String(record.status))}>
        {formatValue(record.status)}
      </Badge>
    ),
  },
  {
    header: "Paid / Advance",
    key: "paidAmount",
    render: (record) => (
      <span className="font-semibold text-emerald-700">
        {formatCurrency(record.paidAmount)}
      </span>
    ),
  },
  {
    header: "Balance Due",
    key: "dueAmount",
    render: (record) => (
      <span
        className={`font-semibold ${
          (record.dueAmount || 0) > 0 ? "text-rose-600" : "text-slate-500"
        }`}
      >
        {formatCurrency(record.dueAmount || 0)}
      </span>
    ),
  },
  {
    header: "Total",
    key: "totalAmount",
    render: (record) => (
      <span className="font-semibold text-slate-900">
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

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

function getStatusVariant(status: string) {
  if (["COMPLETED", "POSTED", "PAID"].includes(status)) return "success";
  if (["PENDING", "DRAFT"].includes(status)) return "blue";
  if (["VOIDED", "CANCELLED", "FAILED"].includes(status)) return "error";
  return "neutral";
}

export default function PosSalesPage() {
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
  const permissions = ["retail-pos-create", "retail-pos-edit", "retail-pos-view", "retail-pos-delete"];
  const canCreate = permissions.includes("retail-pos-create");
  const canEdit = permissions.includes("retail-pos-edit");
  const canDelete = permissions.includes("retail-pos-delete");

  useEffect(() => {
    let cancelled = false;

    async function loadRecords() {
      try {
        setLoading(true);
        setErrorMessage("");
        const result = await fetchRetailSales({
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
            error instanceof Error ? error.message : "Failed to fetch POS Sales transactions.",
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


  const isEditablePosRecord = (record?: RetailTransactionRecord) =>
    ["PENDING", "DRAFT"].includes(String(record?.status || "").toUpperCase());

  function openTransaction(record: RetailTransactionRecord, mode: "edit" | "view") {
    const effectiveMode = mode === "edit" && !isEditablePosRecord(record) ? "view" : mode;
    router.push(
      effectiveMode === "view"
        ? `/retail-pos/possales/${record.id}?mode=view`
        : `/retail-pos/possales/${record.id}`,
    );
  }

  async function handleDelete(record: RetailTransactionRecord) {
    if (!isEditablePosRecord(record)) {
      setErrorMessage("Only PENDING POS transactions can be deleted.");
      return;
    }
    const confirmed = window.confirm(
      `Delete POS Sale ${record.transactionNo || record.id}?`,
    );
    if (!confirmed) return;

    try {
      setErrorMessage("");
      await deleteRetailTransaction(record.id);
      setReloadKey((previous) => previous + 1);
    } catch (error) {
      console.error(error);
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to delete POS Sale.",
      );
    }
  }

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">POS Sales</h1>
          <p className="text-xs font-medium text-slate-500">
            Create and manage completed retail sales transactions from the backend.
          </p>
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={() => router.push("/retail-pos/possales/new")}
            className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700"
          >
            <Plus size={16} strokeWidth={3} />
            New POS Sale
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
        searchPlaceholder="Search sales..."
        records={data}
        filterValues={filterValues}
        onFilterChange={setFilterValues}
      />

      {loading ? (
        <div className="py-5">
          <div className="z-50 h-1 w-full overflow-hidden bg-gray-200">
            <div className="h-full animate-linear-loading bg-blue-100" />
          </div>
          <div className="animate-pulse py-20 text-center text-sm text-slate-400">
            Synchronizing POS Sales with the backend...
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
          onEdit={canEdit ? (record) => openTransaction(record, "edit") : undefined}
          onDelete={canDelete ? handleDelete : undefined}
          onView={(record) => openTransaction(record, "view")}
          onPrint={(record) => window.open(`/print/pos/invoice/${record.id}`, '_blank')}
          canEditRow={isEditablePosRecord}
          canDeleteRow={isEditablePosRecord}
        />
      )}
    </div>
  );
}
