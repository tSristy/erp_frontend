"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import ListToolbar from "@/components/ui/ListToolbar";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { deletePaymentReceipt, fetchPaymentReceipts } from "@/services/finance/payment-receipt-service";

export default function PaymentReceiptPage() {
  const router = useRouter();
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const itemsPerPage = 10;

  const columns: Column<any>[] = [
    { header: "Receipt No", key: "receiptNo", render: (item) => <span className="font-mono text-[13px] font-semibold text-slate-700">{item.receiptNo || "—"}</span> },
    { header: "Date", key: "receiptDate", className: "text-slate-500 font-semibold" },
    {
      header: "Customer",
      key: "customer",
      render: (item) => (
        <div className="flex flex-col">
          <span className="font-semibold text-slate-900">
            {item.customer?.name || item.walkInCustomerName || "Walk-in Customer"}
          </span>
          {item.walkInCustomerPhone && (
            <span className="text-[11px] text-slate-500">{item.walkInCustomerPhone}</span>
          )}
        </div>
      ),
    },
    { header: "Amount", key: "totalAmount", className: "text-slate-500 font-semibold" },
    { header: "Status", key: "status", render: (item) => <Badge variant={item.status === 'POSTED' ? "success" : "neutral"}>{item.status}</Badge> }
  ];

  const loadRecords = async (cancelled = false) => {
    try {
      setLoading(true);
      const result = await fetchPaymentReceipts({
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
      router.push(`/finance/payment-receipt/new`);
    } else if (item && item.id) {
      const modeQuery = mode === "view" ? "?mode=view" : "";
      router.push(`/finance/payment-receipt/${item.id}${modeQuery}`);
    }
  };

  const handleDelete = async (item: any) => {
    if (!item?.id) return;

    const label = item.receiptNo || `#${item.id}`;
    if (!confirm(`Are you sure you want to delete payment receipt ${label}?`)) return;

    try {
      await deletePaymentReceipt(item.id);
      await loadRecords();
    } catch (error) {
      console.error("Failed to delete payment receipt:", error);
      alert(error instanceof Error ? error.message : "Failed to delete payment receipt");
    }
  };

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Payment Receipts
          </h1>
          <p className="text-xs font-medium text-slate-500">
            Manage your customer payment receipts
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
          onDelete={handleDelete}
          showDeleteIcon
          onView={(item) => goToManage("view", item)}
          onPrint={(item) => window.open(`/print/finance/payment-receipt/${item.id}`, '_blank')}
        />
      )}
    </div>
  );
}
