"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import ListToolbar from "@/components/ui/ListToolbar";
import { DataTable, type Column } from "@/components/ui/DataTable";
import type { GoodsReceiptRecord } from "@/types/inventory/goods-receipt";
import { deleteGoodsReceipt, fetchGoodsReceipts } from "@/services/inventory/goods-receipt-service";

export default function GoodsReceiptListPage() {
  const router = useRouter();
  const [data, setData] = useState<GoodsReceiptRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const itemsPerPage = 10;

  const columns: Column<GoodsReceiptRecord>[] = [
    { header: "GRN No", key: "grnNo", render: (item) => <span className="font-mono text-[13px] font-semibold text-slate-700">{item.grnNo}</span> },
    { header: "Date", key: "grnDate", className: "text-slate-500 font-semibold" },
    { header: "Vendor", key: "vendor", render: (item) => <span className="font-semibold text-slate-900">{item.vendor || "—"}</span> },
    { header: "Amount", key: "totalAmount", render: (item) => <span className="text-slate-500 font-semibold">{Number(item.totalAmount || 0).toLocaleString()}</span> },
    { header: "Status", key: "status", render: (item) => <Badge variant={item.status === 'POSTED' ? "success" : "neutral"}>{item.status}</Badge> }
  ];

  const loadRecords = async (cancelled = false) => {
    try {
      setLoading(true);
      const result = await fetchGoodsReceipts({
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

  const isDraftRecord = (record?: GoodsReceiptRecord) =>
    String(record?.status || "DRAFT").toUpperCase() === "DRAFT";

  const goToManage = (mode: "create" | "edit" | "view", item?: GoodsReceiptRecord) => {
    if (mode === "create") {
      router.push(`/inventory/goodsreceipt/new`);
    } else if (item && item.id) {
      const effectiveMode = mode === "edit" && !isDraftRecord(item) ? "view" : mode;
      router.push(`/inventory/goodsreceipt/${item.id}?mode=${effectiveMode}`);
    }
  };


  const handleDelete = async (record: GoodsReceiptRecord) => {
    if (!record.id) return;
    if (!isDraftRecord(record)) {
      alert("Only DRAFT goods receipts can be deleted. Create a Purchase Return for POSTED receipts.");
      return;
    }
    if (!confirm("Are you sure you want to delete this goods receipt?")) return;

    try {
      await deleteGoodsReceipt(record.id);
      await loadRecords();
    } catch (error) {
      console.error("Failed to delete goods receipt:", error);
      alert(error instanceof Error ? error.message : "Failed to delete goods receipt.");
    }
  };

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Goods Receipts
          </h1>
          <p className="text-xs font-medium text-slate-500">
            Manage your goods receipts and GRNs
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
          onDelete={handleDelete}
          canDeleteRow={isDraftRecord}
          onView={(item) => goToManage("view", item)}
          onPrint={(item) => window.open(`/print/inventory/goods-receipt/${item.id}`, '_blank')}
        />
      )}
    </div>
  );
}
