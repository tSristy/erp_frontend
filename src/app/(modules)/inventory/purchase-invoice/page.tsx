"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import ListToolbar from "@/components/ui/ListToolbar";
import { DataTable, type Column } from "@/components/ui/DataTable";
import type { PurchaseInvoiceRecord } from "@/types/inventory/purchase-invoice";
import { deletePurchaseInvoice, fetchPurchaseInvoices } from "@/services/inventory/purchase-invoice-service";

export default function PurchaseInvoicePage() {
  const router = useRouter();
  const [data, setData] = useState<PurchaseInvoiceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const itemsPerPage = 10;

  const columns: Column<PurchaseInvoiceRecord>[] = [
    { header: "Invoice No", key: "invoiceNo", render: (item) => <span className="font-mono text-[13px] font-semibold text-slate-700">{item.invoiceNo}</span> },
    { header: "Date", key: "invoiceDate", className: "text-slate-500 font-semibold" },
    { header: "Vendor", key: "vendor", render: (item) => <span className="font-semibold text-slate-900">{item.vendor || "—"}</span> },
    { header: "Amount", key: "totalAmount", render: (item) => <span className="text-slate-500 font-semibold">{Number(item.totalAmount || 0).toLocaleString()}</span> },
    { header: "GRN No", key: "grnNo", render: (item) => <span className="font-semibold text-slate-900">{item.grnNo || "—"}</span> },
    { header: "PO NO", key: "poNo", render: (item) => <span className="font-semibold text-slate-900">{item.poNo || "—"}</span> },
    { header: "Status", key: "status", render: (item) => <Badge variant={item.status === 'POSTED' ? "success" : "neutral"}>{item.status}</Badge> }
  ];

  const loadRecords = async (cancelled = false) => {
    try {
      setLoading(true);
      const result = await fetchPurchaseInvoices({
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
      }
    } finally {
      if (!cancelled) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    let cancelled = false;
    loadRecords(cancelled);
    return () => {
      cancelled = true;
    };
  }, [currentPage, searchTerm]);

  const isDraftRecord = (item?: PurchaseInvoiceRecord) =>
    String(item?.status || "DRAFT").toUpperCase() === "DRAFT";

  const goToManage = (mode: "create" | "edit" | "view", item?: PurchaseInvoiceRecord) => {
    if (mode === "create") {
      router.push(`/inventory/purchase-invoice/new`);
    } else if (item?.id) {
      const effectiveMode = mode === "edit" && !isDraftRecord(item) ? "view" : mode;
      router.push(`/inventory/purchase-invoice/${item.id}?mode=${effectiveMode}`);
    }
  };

  const handleDelete = async (item: PurchaseInvoiceRecord) => {
    if (!isDraftRecord(item)) {
      alert("Only DRAFT purchase invoices can be deleted.");
      return;
    }
    if (!confirm(`Delete purchase invoice ${item.invoiceNo || item.id}?`)) return;

    try {
      await deletePurchaseInvoice(item.id);
      await loadRecords();
    } catch (error) {
      console.error("Failed to delete purchase invoice:", error);
      alert(error instanceof Error ? error.message : "Failed to delete purchase invoice.");
    }
  };

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Purchase Invoices
          </h1>
          <p className="text-xs font-medium text-slate-500">
            Manage your purchase invoices
          </p>
        </div>

        <button
          onClick={() => goToManage("create")}
          className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700 hover:cursor-pointer"
          >
            <Plus size={16} strokeWidth={3} />
            Create new
        </button>
      </div>

      

            <ListToolbar
        searchValue={searchTerm}
        onSearchChange={(value) => {
          setSearchTerm(value);
          setCurrentPage(1);
        }}
        searchPlaceholder="Search records..."
        records={data}
      />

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
          onEdit={(item) => goToManage("edit", item)}
          canEditRow={isDraftRecord}
          onView={(item) => goToManage("view", item)}
          onDelete={handleDelete}
          canDeleteRow={isDraftRecord}
          showDeleteIcon
        />
      )}
    </div>
  );
}
