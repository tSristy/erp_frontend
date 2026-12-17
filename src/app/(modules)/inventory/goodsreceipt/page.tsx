"use client";
import DocumentQuantityCell from "@/components/transactions/DocumentQuantityCell";
import CsvExportButton from "@/components/transactions/CsvExportButton";
import { downloadDocumentLinesCsv, fetchAllPages } from "@/utils/transactions/csv-export";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Plus, RotateCcw, Send } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import ListToolbar from "@/components/ui/ListToolbar";
import { DataTable, type Column } from "@/components/ui/DataTable";
import type { GoodsReceiptRecord } from "@/types/inventory/goods-receipt";
import { createGoodsReceiptReturn, deleteGoodsReceipt, fetchGoodsReceipts, postGoodsReceipt } from "@/services/inventory/goods-receipt-service";
import { getGoodsReceiptById } from "@/services/inventory/goods-receipt-service";
import { fetchPurchaseOrders } from "@/services/inventory/purchase-order-service";

function matchesGrnPoFilter(record: GoodsReceiptRecord, filter: string, poNumberById: Record<string, string>): boolean {
  const normalized = filter.trim().toLowerCase();
  if (!normalized) return true;
  const poNumber = record.purchaseOrderNo ||
    (record.purchaseOrderId ? poNumberById[String(record.purchaseOrderId)] : "") || "";
  return poNumber.toLowerCase().includes(normalized);
}

export default function GoodsReceiptListPage() {
  const router = useRouter();
  const [data, setData] = useState<GoodsReceiptRecord[]>([]);
  const [poNumberById, setPoNumberById] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [postingId, setPostingId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [poFilter, setPoFilter] = useState("");
  const [appliedPoFilter, setAppliedPoFilter] = useState("");
  const loadVersion = useRef(0);
  useEffect(() => {
    const timer = window.setTimeout(() => { setAppliedPoFilter(poFilter); setCurrentPage(1); }, 350);
    return () => window.clearTimeout(timer);
  }, [poFilter]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const itemsPerPage = 10;

  const isDraftRecord = (record?: GoodsReceiptRecord) =>
    String(record?.status || "DRAFT").toUpperCase() === "DRAFT";

  const canCreateReturnRow = (record?: GoodsReceiptRecord) =>
    String(record?.status || "").toUpperCase() === "POSTED" &&
    String(record?.receiptType || "INBOUND_RECEIPT").toUpperCase() !== "OUTBOUND_RETURN";

  const handleCreateReturn = async (record: GoodsReceiptRecord) => {
    if (!record.id || !canCreateReturnRow(record)) {
      setErrorMessage("Only POSTED inbound goods receipts can be returned.");
      return;
    }
    if (
      !confirm(
        `Create a draft Purchase Return (OUTBOUND_RETURN) from ${record.grnNo || record.id}? You can review or adjust quantities before posting.`,
      )
    ) {
      return;
    }

    try {
      setPostingId(String(record.id));
      setErrorMessage("");
      setSuccessMessage("");
      const created = (await createGoodsReceiptReturn(record.id)) as { id?: number | string } | undefined;
      if (created?.id) {
        router.push(`/inventory/goodsreceipt/${created.id}?mode=edit`);
      } else {
        setSuccessMessage(`Purchase return created for ${record.grnNo || record.id}.`);
        await loadRecords();
      }
    } catch (error) {
      console.error("Failed to create purchase return:", error);
      setErrorMessage(error instanceof Error ? error.message : "Failed to create purchase return.");
    } finally {
      setPostingId(null);
    }
  };

  const handlePost = async (record: GoodsReceiptRecord) => {
    if (!record.id) return;
    if (!confirm(`Post goods receipt ${record.grnNo || record.id}? This will update stock balances and post accounting entries.`)) {
      return;
    }

    try {
      setPostingId(String(record.id));
      setErrorMessage("");
      setSuccessMessage("");
      await postGoodsReceipt(record.id);
      setSuccessMessage(`Goods receipt ${record.grnNo || record.id} posted successfully.`);
      await loadRecords();
    } catch (error) {
      console.error("Failed to post goods receipt:", error);
      setErrorMessage(error instanceof Error ? error.message : "Failed to post goods receipt.");
    } finally {
      setPostingId(null);
    }
  };

  const columns: Column<GoodsReceiptRecord>[] = [
    { header: "GRN No", key: "grnNo", render: (item) => <span className="font-mono text-[13px] font-semibold text-slate-700">{item.grnNo}</span> },
    {
      header: "Purchase Order No",
      key: "purchaseOrderNo",
      render: (item) => {
        const resolvedPoNo =
          item.purchaseOrderNo ||
          (item.purchaseOrderId ? poNumberById[String(item.purchaseOrderId)] : "") ||
          (item.purchaseOrderId ? `PO #${item.purchaseOrderId}` : "—");
        return (
          <span className="font-mono text-[13px] font-semibold text-accent-blue">
            {resolvedPoNo}
          </span>
        );
      },
    },
    { header: "Date", key: "grnDate", className: "text-slate-500 font-semibold" },
    { header: "Vendor", key: "vendor", render: (item) => <span className="font-semibold text-slate-900">{item.vendor || "—"}</span> },
    { header: "Total Qty", key: "totalDocumentQty", render: (row) => <DocumentQuantityCell id={row.id} getDocument={getGoodsReceiptById} quantityField="quantity" /> },
    { header: "Amount", key: "totalAmount", render: (item) => <span className="text-slate-500 font-semibold">{Number(item.totalAmount || 0).toLocaleString()}</span> },
    { header: "Status", key: "status", render: (item) => <Badge variant={item.status === 'POSTED' ? "success" : "neutral"}>{item.status}</Badge> },
    {
      header: "Posting",
      key: "id",
      render: (item) => {
        const isPostingThis = postingId === String(item.id);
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
              title="Post this Goods Receipt to update inventory and accounting"
            >
              <Send size={12} />
              {isPostingThis ? "Posting..." : "Post Receipt"}
            </button>
          );
        }

        if (String(item.status || "").toUpperCase() === "POSTED") {
          return (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
              <CheckCircle2 size={13} />
              Posted
            </span>
          );
        }

        return <span className="text-xs text-slate-400">—</span>;
      },
    },
  ];

  const loadRecords = async () => {
    const version = ++loadVersion.current;
    try {
      setLoading(true);
      setErrorMessage("");
      let purchaseOrders: Awaited<ReturnType<typeof fetchPurchaseOrders>>["data"] = [];
      try {
        purchaseOrders = appliedPoFilter.trim()
          ? await fetchAllPages((page, limit) => fetchPurchaseOrders({ page, limit }))
          : (await fetchPurchaseOrders({ page: 1, limit: 500 })).data;
      } catch (error) {
        // A user with GRN read access may not have PO master read access.
        // Preserve the GRN list, but never silently return incomplete PO-filter results.
        if (appliedPoFilter.trim()) throw new Error("Cannot verify PO numbers: purchase-order lookup failed. " + (error instanceof Error ? error.message : ""));
      }
      if (version !== loadVersion.current) return;
      const poMap: Record<string, string> = {};
      for (const po of purchaseOrders) if (po.id && po.poNo) poMap[String(po.id)] = String(po.poNo);
      setPoNumberById(poMap);
      if (appliedPoFilter.trim()) {
        // PO number may not be indexed by the GRN backend search endpoint. Scan ALL
        // server pages and filter by the resolved PO document number, never the 10 visible rows.
        const allReceipts = await fetchAllPages((page, limit) =>
          fetchGoodsReceipts({ page, limit, search: searchTerm }),
        );
        if (version !== loadVersion.current) return;
        const matched = allReceipts.filter((record) => matchesGrnPoFilter(record, appliedPoFilter, poMap));
        setTotalItems(matched.length);
        setData(matched.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage));
      } else {
        const result = await fetchGoodsReceipts({ page: currentPage, limit: itemsPerPage, search: searchTerm });
        if (version !== loadVersion.current) return;
        setData(result.data);
        setTotalItems(result.total);
      }
    } catch (error) {
      if (version !== loadVersion.current) return;
      console.error("Failed to filter goods receipts:", error);
      setData([]);
      setTotalItems(0);
      setErrorMessage(error instanceof Error ? error.message : "Failed to load goods receipts.");
    } finally {
      if (version === loadVersion.current) setLoading(false);
    }
  };

  useEffect(() => {
    void loadRecords();
    return () => { loadVersion.current += 1; };
  }, [currentPage, searchTerm, appliedPoFilter]);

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
        extraFilters={
          <label className="relative block w-[250px] max-w-full" title="Filter Goods Receipts by Purchase Order Number">
            <span className="sr-only">Filter by Purchase Order Number</span>
            <input
              type="search"
              list="grn-purchase-order-options"
              value={poFilter}
              onChange={(event) => setPoFilter(event.target.value)}
              placeholder="Filter by PO number..."
              className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-3 pr-9 text-xs font-medium text-slate-700 outline-none transition-colors focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5"
            />
            {poFilter && (
              <button
                type="button"
                onClick={() => setPoFilter("")}
                title="Clear PO number filter"
                aria-label="Clear PO number filter"
                className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                &times;
              </button>
            )}
            <datalist id="grn-purchase-order-options">
              {Object.values(poNumberById).map((number) => <option key={number} value={number} />)}
            </datalist>
          </label>
        }
        actions={<CsvExportButton onExport={() => downloadDocumentLinesCsv<GoodsReceiptRecord>({
          filename: "goods_receipts_details.csv",
          fetchPage: (page, limit) => fetchGoodsReceipts({ page, limit, search: searchTerm }),
          fetchDetail: getGoodsReceiptById,
          quantityField: "quantity",
          getDocumentInfo: (r, detailForm) => ({ number: r.grnNo, date: r.grnDate, party: r.vendor, warehouse: r.warehouse, reference: r.purchaseOrderNo || (detailForm as { purchaseOrderNo?: string }).purchaseOrderNo || poNumberById[String(r.purchaseOrderId || "")], status: r.status, amount: r.totalAmount }),
          matches: (r) => matchesGrnPoFilter(r, appliedPoFilter, poNumberById),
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
          onDelete={handleDelete}
          canDeleteRow={isDraftRecord}
          onView={(item) => goToManage("view", item)}
          extraActions={[
            {
              label: "Create Return",
              icon: <RotateCcw size={14} className="text-amber-600" />,
              onClick: (item) => {
                void handleCreateReturn(item);
              },
              show: canCreateReturnRow,
              className: "text-amber-700 hover:bg-amber-50",
            },
          ]}
          onPrint={(item) => window.open(`/print/inventory/goods-receipt/${item.id}`, '_blank')}
        />
      )}
    </div>
  );
}
