"use client";
import DocumentQuantityCell from "@/components/transactions/DocumentQuantityCell";
import CsvExportButton from "@/components/transactions/CsvExportButton";
import { downloadDocumentLinesCsv } from "@/utils/transactions/csv-export";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Plus, Send, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import ListToolbar from "@/components/ui/ListToolbar";
import { DataTable, type Column } from "@/components/ui/DataTable";
import type { PurchaseInvoiceRecord } from "@/types/inventory/purchase-invoice";
import {
  deletePurchaseInvoice,
  fetchPurchaseInvoices,
  postPurchaseInvoice,
  updatePurchaseInvoiceStatus,
} from "@/services/inventory/purchase-invoice-service";
import { getPurchaseInvoiceById } from "@/services/inventory/purchase-invoice-service";

export default function PurchaseInvoicePage() {
  const router = useRouter();
  const [data, setData] = useState<PurchaseInvoiceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [postingId, setPostingId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const itemsPerPage = 10;

  const isDraftRecord = (item?: PurchaseInvoiceRecord) =>
    String(item?.status || "DRAFT").toUpperCase() === "DRAFT";

  const handlePost = async (item: PurchaseInvoiceRecord) => {
    if (!item.id) return;
    if (
      !confirm(
        `Post purchase invoice ${item.invoiceNo || item.id}? This will update GRN invoiced quantities and post accounting entries.`,
      )
    ) {
      return;
    }

    try {
      setPostingId(String(item.id));
      setErrorMessage("");
      setSuccessMessage("");
      await postPurchaseInvoice(item.id);
      setSuccessMessage(`Purchase invoice ${item.invoiceNo || item.id} posted successfully.`);
      await loadRecords();
    } catch (error) {
      console.error("Failed to post purchase invoice:", error);
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to post purchase invoice.",
      );
    } finally {
      setPostingId(null);
    }
  };

  const handleCancel = async (item: PurchaseInvoiceRecord) => {
    if (!item.id) return;
    if (
      !confirm(
        `Cancel & reverse purchase invoice ${item.invoiceNo || item.id}? This will reverse its GL journal entry, revert GRN invoiced quantities, and undo landed-cost stock revaluations.`,
      )
    ) {
      return;
    }

    try {
      setPostingId(String(item.id));
      setErrorMessage("");
      setSuccessMessage("");
      await updatePurchaseInvoiceStatus(item.id, "CANCELLED");
      setSuccessMessage(`Purchase invoice ${item.invoiceNo || item.id} cancelled and reversed successfully.`);
      await loadRecords();
    } catch (error) {
      console.error("Failed to cancel purchase invoice:", error);
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to cancel purchase invoice.",
      );
    } finally {
      setPostingId(null);
    }
  };

  const columns: Column<PurchaseInvoiceRecord>[] = [
    { header: "Invoice No", key: "invoiceNo", render: (item) => <span className="font-mono text-[13px] font-semibold text-slate-700">{item.invoiceNo}</span> },
    { header: "Date", key: "invoiceDate", className: "text-slate-500 font-semibold" },
    { header: "Vendor", key: "vendor", render: (item) => <span className="font-semibold text-slate-900">{item.vendor || "—"}</span> },
    { header: "Total Qty", key: "totalDocumentQty", render: (row) => <DocumentQuantityCell id={row.id} getDocument={getPurchaseInvoiceById} quantityField="quantity" /> },
    { header: "Amount", key: "totalAmount", render: (item) => <span className="text-slate-500 font-semibold">{Number(item.totalAmount || 0).toLocaleString()}</span> },
    { header: "GRN No", key: "grnNo", render: (item) => <span className="font-semibold text-slate-900">{item.grnNo || "—"}</span> },
    { header: "PO NO", key: "poNo", render: (item) => <span className="font-semibold text-slate-900">{item.poNo || "—"}</span> },
    {
      header: "Status",
      key: "status",
      render: (item) => {
        const st = String(item.status || "DRAFT").toUpperCase();
        const variant = st === "POSTED" || st === "PAID" ? "success" : st === "CANCELLED" ? "error" : "neutral";
        return <Badge variant={variant}>{item.status}</Badge>;
      },
    },
    {
      header: "Posting",
      key: "id",
      render: (item) => {
        const isPostingThis = postingId === String(item.id);
        const normalizedStatus = String(item.status || "DRAFT").toUpperCase();

        if (isDraftRecord(item)) {
          return (
            <button
              type="button"
              disabled={isPostingThis}
              onClick={(e) => {
                e.stopPropagation();
                void handlePost(item);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-bold uppercase tracking-tight text-accent-blue transition-all hover:bg-accent-blue hover:text-white disabled:cursor-not-allowed disabled:opacity-60 hover:cursor-pointer"
              title="Post this Purchase Invoice to update GRN invoiced quantity and accounting"
            >
              <Send size={12} />
              {isPostingThis ? "Posting..." : "Post Invoice"}
            </button>
          );
        }

        if (normalizedStatus === "POSTED") {
          return (
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
                <CheckCircle2 size={13} />
                Posted
              </span>
              <button
                type="button"
                disabled={isPostingThis}
                onClick={(e) => {
                  e.stopPropagation();
                  void handleCancel(item);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2 py-0.5 text-[11px] font-bold uppercase tracking-tight text-red-600 transition-all hover:bg-red-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-60 hover:cursor-pointer"
                title="Cancel this Purchase Invoice and reverse its GL journal, landed-cost revaluations, and GRN invoiced quantities"
              >
                <XCircle size={12} />
                {isPostingThis ? "Reversing..." : "Reverse"}
              </button>
            </div>
          );
        }

        if (normalizedStatus === "PAID") {
          return (
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
                <CheckCircle2 size={13} />
                Paid
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  router.push("/finance/payment-voucher");
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-tight text-amber-700 transition-all hover:bg-amber-600 hover:text-white hover:cursor-pointer"
                title="This invoice is PAID. Reverse its Payment Voucher first to reopen and reverse this invoice."
              >
                Reverse Voucher First
              </button>
            </div>
          );
        }

        if (normalizedStatus === "CANCELLED") {
          return (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-600">
              <XCircle size={13} />
              Reversed
            </span>
          );
        }

        return <span className="text-xs text-slate-400">—</span>;
      },
    },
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

      {errorMessage && (
        <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
          {errorMessage}
        </div>
      )}

      {successMessage && (
        <div className="mb-6 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
          {successMessage}
        </div>
      )}

      <ListToolbar
        actions={<CsvExportButton onExport={() => downloadDocumentLinesCsv<PurchaseInvoiceRecord>({
          filename: "purchase_invoices_details.csv",
          fetchPage: (page, limit) => fetchPurchaseInvoices({ page, limit, search: searchTerm }),
          fetchDetail: getPurchaseInvoiceById,
          quantityField: "quantity",
          getDocumentInfo: (r) => ({ number: r.invoiceNo, date: r.invoiceDate, party: r.vendor, reference: r.poNo || r.grnNo, status: r.status, amount: r.totalAmount }),
          
        })} />}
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
          extraActions={[
            {
              label: "Cancel & Reverse",
              icon: <XCircle size={14} className="text-red-600" />,
              onClick: (item) => {
                void handleCancel(item);
              },
              show: (item) => String(item.status || "").toUpperCase() === "POSTED",
              className: "text-red-600 hover:bg-red-50",
            },
          ]}
        />
      )}
    </div>
  );
}
