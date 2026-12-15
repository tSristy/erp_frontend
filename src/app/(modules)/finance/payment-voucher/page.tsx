"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Plus, Send, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import ListToolbar from "@/components/ui/ListToolbar";
import { DataTable, type Column } from "@/components/ui/DataTable";
import {
  deletePaymentVoucher,
  fetchPaymentVouchers,
  updatePaymentVoucherStatus,
} from "@/services/finance/payment-voucher-service";

export default function PaymentVoucherPage() {
  const router = useRouter();
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [postingId, setPostingId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const itemsPerPage = 10;

  const isDraftRecord = (item?: any) =>
    String(item?.status || "DRAFT").toUpperCase() === "DRAFT";

  const handlePost = async (item: any) => {
    if (!item?.id) return;
    const label = item.voucherNo || `#${item.id}`;
    if (
      !confirm(
        `Post payment voucher ${label}? This will allocate the payment to purchase invoices and create GL accounting entries.`,
      )
    ) {
      return;
    }

    try {
      setPostingId(String(item.id));
      setErrorMessage("");
      setSuccessMessage("");
      await updatePaymentVoucherStatus(item.id, "POSTED");
      setSuccessMessage(`Payment voucher ${label} posted successfully.`);
      await loadRecords();
    } catch (error) {
      console.error("Failed to post payment voucher:", error);
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to post payment voucher.",
      );
    } finally {
      setPostingId(null);
    }
  };

  const handleCancel = async (item: any) => {
    if (!item?.id) return;
    const label = item.voucherNo || `#${item.id}`;
    if (
      !confirm(
        `Cancel & reverse payment voucher ${label}? This will reverse its GL journal entry and restore the unpaid balance on linked purchase invoice(s).`,
      )
    ) {
      return;
    }

    try {
      setPostingId(String(item.id));
      setErrorMessage("");
      setSuccessMessage("");
      await updatePaymentVoucherStatus(item.id, "CANCELLED");
      setSuccessMessage(`Payment voucher ${label} cancelled and reversed successfully.`);
      await loadRecords();
    } catch (error) {
      console.error("Failed to cancel payment voucher:", error);
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to cancel payment voucher.",
      );
    } finally {
      setPostingId(null);
    }
  };

  const columns: Column<any>[] = [
    { header: "Voucher No", key: "voucherNo", render: (item) => <span className="font-mono text-[13px] font-semibold text-slate-700">{item.voucherNo || "—"}</span> },
    { header: "Date", key: "voucherDate", className: "text-slate-500 font-semibold" },
    { header: "Vendor", key: "vendor", render: (item) => <span className="font-semibold text-slate-900">{item.vendor?.name}</span> },
    { header: "Amount", key: "totalAmount", render: (item) => <span className="text-slate-500 font-semibold">{Number(item.totalAmount || 0).toLocaleString()}</span> },
    {
      header: "Status",
      key: "status",
      render: (item) => {
        const st = String(item.status || "DRAFT").toUpperCase();
        const variant = st === "POSTED" ? "success" : st === "CANCELLED" ? "error" : "neutral";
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
              title="Post this Payment Voucher to allocate purchase invoices and record GL accounting entries"
            >
              <Send size={12} />
              {isPostingThis ? "Posting..." : "Post Voucher"}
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
                title="Cancel this Payment Voucher, reverse its journal entry, and reopen linked purchase invoice(s)"
              >
                <XCircle size={12} />
                {isPostingThis ? "Reversing..." : "Reverse"}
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
      const result = await fetchPaymentVouchers({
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

  const goToManage = (mode: "create" | "edit" | "view", item?: any) => {
    if (mode === "create") {
      router.push(`/finance/payment-voucher/new`);
    } else if (item && item.id) {
      const modeQuery = mode === "view" ? "?mode=view" : "";
      router.push(`/finance/payment-voucher/${item.id}${modeQuery}`);
    }
  };

  const handleDelete = async (item: any) => {
    if (!item?.id) return;

    const label = item.voucherNo || `#${item.id}`;
    if (!confirm(`Are you sure you want to delete payment voucher ${label}?`)) return;

    try {
      await deletePaymentVoucher(item.id);
      await loadRecords();
    } catch (error) {
      console.error("Failed to delete payment voucher:", error);
      alert(error instanceof Error ? error.message : "Failed to delete payment voucher");
    }
  };

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Payment Vouchers
          </h1>
          <p className="text-xs font-medium text-slate-500">
            Manage your vendor payment vouchers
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
        <div className="mb-4 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-xs font-medium text-red-600">
          {errorMessage}
        </div>
      )}

      {successMessage && (
        <div className="mb-4 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-700">
          {successMessage}
        </div>
      )}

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
          onDelete={handleDelete}
          canDeleteRow={isDraftRecord}
          showDeleteIcon
          onView={(item) => goToManage("view", item)}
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
          onPrint={(item) => window.open(`/print/finance/payment-voucher/${item.id}`, '_blank')}
        />
      )}
    </div>
  );
}
