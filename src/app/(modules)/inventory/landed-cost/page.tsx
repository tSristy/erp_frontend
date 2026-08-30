"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import type { LandedCostVoucherRecord } from "@/types/inventory/landed-cost";
import { fetchLandedCostVouchers, postLandedCostVoucher } from "@/services/inventory/landed-cost-service";

function getStatusVariant(status: string) {
  const normalized = status.toLowerCase();

  if (["posted", "completed", "approved"].includes(normalized)) return "success" as const;
  if (["draft", "pending"].includes(normalized)) return "warning" as const;
  if (["cancelled", "void"].includes(normalized)) return "neutral" as const;

  return "blue" as const;
}

function formatAmount(value: string | number | undefined) {
  const numericValue = Number(value ?? 0);
  if (!Number.isFinite(numericValue)) return String(value ?? "0");
  return numericValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export default function LandedCostPage() {
  const router = useRouter();
  const [data, setData] = useState<LandedCostVoucherRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");
  const [postingId, setPostingId] = useState<string | number | null>(null);

  const itemsPerPage = 10;

  const loadRecords = useCallback(async (cancelled = false) => {
    try {
      setLoading(true);
      setErrorMessage("");
      const result = await fetchLandedCostVouchers({
        page: currentPage,
        limit: itemsPerPage,
        search: searchTerm,
      });

      if (!cancelled) {
        setData(result.data);
        setTotalItems(result.total);
      }
    } catch (error) {
      console.error("Failed to fetch landed cost vouchers:", error);

      if (!cancelled) {
        setData([]);
        setTotalItems(0);
        setErrorMessage(error instanceof Error ? error.message : "Failed to fetch landed cost vouchers.");
      }
    } finally {
      if (!cancelled) setLoading(false);
    }
  }, [currentPage, searchTerm]);

  useEffect(() => {
    let cancelled = false;
    loadRecords(cancelled);

    return () => {
      cancelled = true;
    };
  }, [loadRecords]);

  const goToManage = (mode: "create" | "view", item?: LandedCostVoucherRecord) => {
    if (mode === "create") {
      router.push("/inventory/landed-cost/new");
      return;
    }

    if (item?.id) {
      router.push(`/inventory/landed-cost/${item.id}?mode=view`);
    }
  };

  const handlePost = async (record: LandedCostVoucherRecord) => {
    if (!record.id) return;

    if (!confirm("Are you sure you want to post this landed cost voucher?")) return;

    try {
      setPostingId(record.id);
      setErrorMessage("");
      await postLandedCostVoucher(record.id);
      await loadRecords();
    } catch (error) {
      console.error("Failed to post landed cost voucher:", error);
      setErrorMessage(error instanceof Error ? error.message : "Failed to post landed cost voucher.");
    } finally {
      setPostingId(null);
    }
  };

  const columns: Column<LandedCostVoucherRecord>[] = [
    {
      header: "Voucher No",
      key: "voucherNo",
      render: (item) => (
        <div className="flex flex-col">
          <span className="font-mono text-[13px] font-semibold text-slate-700">{item.voucherNo || "—"}</span>
          {item.referenceNo && <span className="text-[11px] text-slate-500">Ref: {item.referenceNo}</span>}
        </div>
      ),
    },
    { header: "Posting Date", key: "postingDate", className: "text-slate-500 font-semibold" },
    {
      header: "Total Secondary Cost",
      key: "totalSecondaryCost",
      render: (item) => <span className="font-semibold text-slate-700">{formatAmount(item.totalSecondaryCost)}</span>,
    },
    {
      header: "Status",
      key: "status",
      render: (item) => <Badge variant={getStatusVariant(item.status)}>{item.status || "DRAFT"}</Badge>,
    },
    {
      header: "Posting",
      key: "id",
      render: (item) => {
        const isPosted = item.status?.toUpperCase() === "POSTED";

        return (
          <button
            type="button"
            disabled={isPosted || postingId === item.id}
            onClick={() => handlePost(item)}
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-[11px] font-bold uppercase text-slate-600 transition-colors hover:border-accent-blue hover:text-accent-blue disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isPosted ? "Posted" : postingId === item.id ? "Posting..." : "Post"}
          </button>
        );
      },
    },
  ];

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Landed Costs</h1>
          <p className="text-xs font-medium text-slate-500">Create, view, and post landed cost vouchers.</p>
        </div>

        <button
          type="button"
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

      <div className="relative mb-6">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
        <input
          type="text"
          value={searchTerm}
          onChange={(event) => {
            setSearchTerm(event.target.value);
            setCurrentPage(1);
          }}
          placeholder="Search by voucher or reference no..."
          className="w-full max-w-lg rounded-xl border border-slate-200 bg-white py-2.5 pl-12 pr-4 text-sm shadow-sm outline-none transition-all focus:border-accent-blue"
        />
      </div>

      {loading ? (
        <div className="py-5">
          <div className="z-50 h-1 w-full overflow-hidden bg-gray-200">
            <div className="h-full animate-linear-loading bg-blue-100" />
          </div>
          <div className="animate-pulse py-20 text-center text-sm text-slate-400">
            Synchronizing with server...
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
          onView={(item) => goToManage("view", item)}
        />
      )}
    </div>
  );
}
