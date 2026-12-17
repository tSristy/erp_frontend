"use client";
import DocumentQuantityCell from "@/components/transactions/DocumentQuantityCell";
import CsvExportButton from "@/components/transactions/CsvExportButton";
import { downloadDocumentLinesCsv } from "@/utils/transactions/csv-export";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, ExternalLink, Plus, Send, Upload } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import ListToolbar, { applyListFilters, type ListFilterValues } from "@/components/ui/ListToolbar";
import BulkUploadModal from "@/components/inventory/BulkUploadModal";
import type { PurchaseOrderRecord } from "@/types/inventory/purchase-order";
import {
  deletePurchaseOrder,
  downloadPurchaseOrderUploadTemplate,
  fetchPurchaseOrders,
  submitPurchaseOrderToWorkflow,
  uploadPurchaseOrdersWithGrnFile,
} from "@/services/inventory/purchase-order-service";
import { getPurchaseOrderById } from "@/services/inventory/purchase-order-service";

function getBadgeVariant(value: string | number | boolean | undefined) {
  const normalized = String(value ?? "").toLowerCase();

  if (["active", "completed", "posted", "approved", "closed", "true"].includes(normalized)) return "success" as const;
  if (["draft", "pending", "submitted", "partial_received"].includes(normalized)) return "warning" as const;
  if (["cancelled", "rejected", "inactive", "false"].includes(normalized)) return "neutral" as const;

  return "blue" as const;
}

function formatValue(value: string | number | boolean | undefined) {
  if (typeof value === "boolean") return value ? "Active" : "Inactive";
  return String(value ?? "—");
}

export default function PurchaseOrderPage() {
  const router = useRouter();
  const [data, setData] = useState<PurchaseOrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [submittingId, setSubmittingId] = useState<number | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [listFilters, setListFilters] = useState<ListFilterValues>({});
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [bulkUploadOpen, setBulkUploadOpen] = useState(false);

  const itemsPerPage = 10;
  const permissions = ["inventory-create", "inventory-view"];
  const canCreate = permissions.includes("inventory-create");

  const loadRecords = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMessage("");
      const result = await fetchPurchaseOrders({ page: currentPage, limit: itemsPerPage, search: searchTerm });
      setData(result.data);
      setTotalItems(result.total);
    } catch (error) {
      console.error("Failed to fetch purchase orders:", error);
      setData([]);
      setTotalItems(0);
      setErrorMessage(error instanceof Error ? error.message : "Failed to fetch purchase orders.");
    } finally {
      setLoading(false);
    }
  }, [currentPage, searchTerm]);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  const isDraftRecord = (record?: PurchaseOrderRecord) => {
    const status = String(record?.status || "DRAFT").toUpperCase();
    return status === "DRAFT" || status === "REJECTED";
  };

  const canSubmitToWorkflow = (record?: PurchaseOrderRecord) => {
    const status = String(record?.status || "DRAFT").toUpperCase();
    return (
      status === "DRAFT" ||
      status === "REJECTED" ||
      (status === "SUBMITTED" && (!record?.workflowInstanceId || Number(record.workflowInstanceId) <= 0))
    );
  };

  const handleSendToWorkflow = useCallback(
    async (record: PurchaseOrderRecord) => {
      if (!record.id) return;
      try {
        setSubmittingId(record.id);
        setErrorMessage("");
        setSuccessMessage("");
        const updated = await submitPurchaseOrderToWorkflow(record.id);
        setSuccessMessage(
          `Purchase order ${updated.poNo || record.poNo || record.id} submitted to workflow${
            updated.workflowInstanceId ? ` (Instance #${updated.workflowInstanceId})` : ""
          } for approval.`,
        );
        await loadRecords();
      } catch (error) {
        console.error("Failed to submit purchase order to workflow:", error);
        setErrorMessage(
          error instanceof Error ? error.message : "Failed to submit purchase order to workflow.",
        );
      } finally {
        setSubmittingId(null);
      }
    },
    [loadRecords],
  );

  const columns = useMemo<Column<PurchaseOrderRecord>[]>(
    () => [
      {
        header: "PO No",
        key: "poNo",
        render: (record) => (
          <span className="font-semibold leading-tight text-slate-900">
            {formatValue(record.poNo)}
          </span>
        ),
      },
      {
        header: "Date",
        key: "poDate",
        render: (record) => <span className="text-slate-500">{formatValue(record.poDate)}</span>,
      },
      {
        header: "Vendor",
        key: "vendor",
        render: (record) => <span className="text-slate-500">{formatValue(record.vendor)}</span>,
      },
      {
        header: "Warehouse",
        key: "warehouse",
        render: (record) => <span className="text-slate-500">{formatValue(record.warehouse)}</span>,
      },
      { header: "Total Qty", key: "totalDocumentQty", render: (row) => <DocumentQuantityCell id={row.id} getDocument={getPurchaseOrderById} quantityField="orderedQty" /> },
      {
        header: "Status",
        key: "status",
        render: (record) => (
          <Badge variant={getBadgeVariant(record.status)}>{formatValue(record.status)}</Badge>
        ),
      },
      {
        header: "Total",
        key: "totalAmount",
        render: (record) => (
          <span className="font-mono text-sm text-slate-600">
            {Number(record.totalAmount ?? 0).toLocaleString()}
          </span>
        ),
      },
      {
        header: "Workflow",
        key: "workflowInstanceId",
        render: (record) => {
          const status = String(record.status || "DRAFT").toUpperCase();
          const isSubmitting = submittingId === record.id;

          if (canSubmitToWorkflow(record)) {
            return (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={(e) => {
                  e.stopPropagation();
                  handleSendToWorkflow(record);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-bold uppercase tracking-tight text-accent-blue transition-all hover:bg-accent-blue hover:text-white disabled:cursor-not-allowed disabled:opacity-60 hover:cursor-pointer"
                title="Submit this Purchase Order for Workflow Approval"
              >
                <Send size={12} />
                {isSubmitting
                  ? "Sending..."
                  : status === "REJECTED"
                    ? "Resubmit"
                    : "Send to Workflow"}
              </button>
            );
          }

          if (status === "SUBMITTED") {
            return (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  router.push("/workflow");
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-bold uppercase tracking-tight text-amber-700 transition-all hover:bg-amber-100 hover:cursor-pointer"
                title="View Pending Approval in Workflow Inbox"
              >
                <span>In Workflow{record.workflowInstanceId ? ` #${record.workflowInstanceId}` : ""}</span>
                <ExternalLink size={11} />
              </button>
            );
          }

          if (["APPROVED", "PARTIAL_RECEIVED", "CLOSED"].includes(status)) {
            return (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
                <CheckCircle2 size={13} />
                Approved
              </span>
            );
          }

          return <span className="text-xs text-slate-400">—</span>;
        },
      },
    ],
    [handleSendToWorkflow, router, submittingId],
  );

  const goToManage = (mode: "create" | "view" | "edit", record?: PurchaseOrderRecord) => {
    if (mode === "create") {
      router.push("/inventory/purchaseorder/new");
      return;
    }

    if (!record?.id) return;
    const effectiveMode = mode === "edit" && !isDraftRecord(record) ? "view" : mode;
    router.push(`/inventory/purchaseorder/${record.id}${effectiveMode === "edit" ? "?mode=edit" : ""}`);
  };

  const handleDelete = async (record: PurchaseOrderRecord) => {
    if (!record.id) return;
    if (!isDraftRecord(record)) {
      setErrorMessage("Only DRAFT purchase orders can be deleted.");
      return;
    }
    if (!confirm(`Delete purchase order ${record.poNo || record.id}?`)) return;

    try {
      setErrorMessage("");
      await deletePurchaseOrder(record.id);
      await loadRecords();
    } catch (error) {
      console.error("Failed to delete purchase order:", error);
      setErrorMessage(error instanceof Error ? error.message : "Failed to delete purchase order.");
    }
  };

  const filteredData = applyListFilters(data, listFilters);

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Purchase Order</h1>
          <p className="text-xs font-medium text-slate-500">Create and view purchase orders from backend.</p>
        </div>

        {canCreate && (
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setBulkUploadOpen(true)}
              className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-bold uppercase text-slate-700 shadow-xs transition-all hover:border-accent-blue hover:text-accent-blue hover:cursor-pointer"
            >
              <Upload size={15} />
              Upload PO + GRN
            </button>
            <button
              type="button"
              onClick={() => goToManage("create")}
              className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700 hover:cursor-pointer"
            >
              <Plus size={16} strokeWidth={3} />
              Create new
            </button>
          </div>
        )}
      </div>

      {errorMessage && (
        <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
          {errorMessage}
        </div>
      )}

      {successMessage && (
        <div className="mb-6 flex items-center justify-between rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
          <span>{successMessage}</span>
          <button
            type="button"
            onClick={() => router.push("/workflow")}
            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1 text-xs font-bold uppercase text-white transition-all hover:bg-emerald-700 hover:cursor-pointer"
          >
            Open Workflow Inbox
            <ExternalLink size={12} />
          </button>
        </div>
      )}

      <ListToolbar
        actions={<CsvExportButton onExport={() => downloadDocumentLinesCsv<PurchaseOrderRecord>({
          filename: "purchase_orders_details.csv",
          fetchPage: (page, limit) => fetchPurchaseOrders({ page, limit, search: searchTerm }),
          fetchDetail: getPurchaseOrderById,
          quantityField: "orderedQty",
          getDocumentInfo: (r) => ({ number: r.poNo, date: r.poDate, party: r.vendor, warehouse: r.warehouse, reference: r.orderType, status: r.status, amount: r.totalAmount }),
          matches: (r) => applyListFilters([r], listFilters).length > 0,
        })} />}
        searchValue={searchTerm}
        onSearchChange={(value) => {
          setSearchTerm(value);
          setCurrentPage(1);
        }}
        searchPlaceholder="Search by PO number, vendor or status..."
        records={data}
        filterLabels={["Status", "Vendor"]}
        filterValues={listFilters}
        onFilterChange={(values) => {
          setListFilters(values);
          setCurrentPage(1);
        }}
      />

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
          data={filteredData}
          currentPage={currentPage}
          totalPages={Math.max(1, Math.ceil(totalItems / itemsPerPage))}
          onPageChange={setCurrentPage}
          totalItems={totalItems}
          itemsPerPage={itemsPerPage}
          onEdit={(record) => goToManage("edit", record)}
          canEditRow={isDraftRecord}
          onView={(record) => goToManage("view", record)}
          onDelete={handleDelete}
          canDeleteRow={isDraftRecord}
          showDeleteIcon
          onPrint={(record) => window.open(`/print/inventory/purchase-order/${record.id}`, '_blank')}
        />
      )}

      <BulkUploadModal
        open={bulkUploadOpen}
        onClose={() => setBulkUploadOpen(false)}
        title="Bulk Upload Purchase Orders + GRNs"
        description="Creates APPROVED Purchase Orders (bypassing workflow) and linked DRAFT GRNs at net unit cost (after line discount). Supports serial and non-serial products."
        identifierLabel="PO Group"
        createdDocumentLabel="PO No"
        secondaryDocumentLabel="GRN No (Draft)"
        columns={[
          { name: "poGroup", required: true },
          { name: "vendorCode", required: true },
          { name: "warehouseCode", required: true },
          { name: "locationCode" },
          { name: "productSku", required: true },
          { name: "quantity", required: true },
          { name: "unitPrice", required: true },
          { name: "lineDiscount" },
          { name: "serialNumbers" },
          { name: "variantSku" },
          { name: "poDate" },
          { name: "grnDate" },
          { name: "batchNo" },
          { name: "manufactureDate" },
          { name: "expiryDate" },
          { name: "orderType" },
          { name: "remarks" },
        ]}
        onDownloadTemplate={downloadPurchaseOrderUploadTemplate}
        onUpload={(file) => uploadPurchaseOrdersWithGrnFile(file)}
        onUploadSuccess={() => {
          setCurrentPage(1);
          void loadRecords();
        }}
      />
    </div>
  );
}
