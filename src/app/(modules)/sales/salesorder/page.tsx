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
import type { SalesOrderRecord } from "@/types/sales/sales-order";
import {
  deleteSalesOrder,
  downloadSalesOrderUploadTemplate,
  fetchSalesOrders,
  submitSalesOrderToWorkflow,
  uploadSalesOrdersFile,
} from "@/services/sales/sales-order-service";
import { getSalesOrder } from "@/services/sales/sales-order-service";

function formatOrderNo(orderNo: string | undefined, id: number): string {
  if (orderNo && orderNo.trim() && !/^\d+$/.test(orderNo.trim())) {
    return orderNo.trim();
  }
  const numericId = orderNo && /^\d+$/.test(orderNo.trim()) ? Number(orderNo.trim()) : id;
  return `SO-${String(numericId).padStart(5, "0")}`;
}

function formatValue(value: string | number | boolean | undefined) {
  if (typeof value === "boolean") return value ? "Yes" : "No";
  return String(value ?? "—").replaceAll("_", " ");
}

function formatCurrency(value: number | undefined) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "BDT", maximumFractionDigits: 0 }).format(value ?? 0);
}

function getStatusVariant(status: string) {
  const normalized = String(status || "").toUpperCase();
  if (["ACCEPTED", "CONFIRMED", "SHIPPED", "DELIVERED", "INVOICED", "POSTED", "PAID"].includes(normalized)) return "success";
  if (["DRAFT", "SUBMITTED", "SENT"].includes(normalized)) return "warning";
  if (["EXPIRED", "REJECTED", "CANCELLED"].includes(normalized)) return "error";
  return "neutral";
}

export default function OrderPage() {
  const router = useRouter();
  const [data, setData] = useState<SalesOrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [listFilters, setListFilters] = useState<ListFilterValues>({});
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [submittingId, setSubmittingId] = useState<number | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [bulkUploadOpen, setBulkUploadOpen] = useState(false);

  const itemsPerPage = 10;
  const permissions = ["sales-create", "sales-edit", "sales-view", "sales-delete"];
  const canCreate = permissions.includes("sales-create");
  const canEdit = permissions.includes("sales-edit");
  const canDelete = permissions.includes("sales-delete");

  const isDraftRecord = (record?: SalesOrderRecord) => {
    const status = String(record?.status || "DRAFT").toUpperCase();
    return status === "DRAFT" || status === "REJECTED";
  };

  const canSubmitToWorkflow = (record?: SalesOrderRecord) => {
    const status = String(record?.status || "DRAFT").toUpperCase();
    return (
      status === "DRAFT" ||
      status === "REJECTED" ||
      (status === "SUBMITTED" && (!record?.workflowInstanceId || Number(record.workflowInstanceId) <= 0))
    );
  };

  const handleSendToWorkflow = useCallback(
    async (record: SalesOrderRecord) => {
      if (!record.id) return;
      try {
        setSubmittingId(record.id);
        setErrorMessage("");
        setSuccessMessage("");
        const updated = await submitSalesOrderToWorkflow(record.id);
        setSuccessMessage(
          `Sales order ${updated.orderNo || formatOrderNo(record.orderNo, record.id)} submitted to workflow${
            updated.workflowInstanceId ? ` (Instance #${updated.workflowInstanceId})` : ""
          } for approval.`,
        );
        setReloadKey((previous) => previous + 1);
      } catch (error) {
        console.error("Failed to submit sales order to workflow:", error);
        setErrorMessage(
          error instanceof Error ? error.message : "Failed to submit sales order to workflow.",
        );
      } finally {
        setSubmittingId(null);
      }
    },
    [],
  );

  const columns = useMemo<Column<SalesOrderRecord>[]>(
    () => [
      {
        header: "Order No",
        key: "orderNo",
        render: (record) => (
          <div className="flex flex-col">
            <span className="font-semibold leading-tight text-slate-900">{formatOrderNo(record.orderNo, record.id)}</span>
            <span className="text-[11px] text-slate-500">{formatValue(record.orderDate)}</span>
          </div>
        ),
      },
      {
        header: "Customer",
        key: "customer",
        render: (record) => <span className="font-medium text-slate-700">{formatValue(record.customer)}</span>,
      },
      {
        header: "Order Type",
        key: "orderType",
        render: (record) => <span className="text-slate-500">{formatValue(record.orderType)}</span>,
      },
      {
        header: "Reference Order",
        key: "referenceOrder",
        render: (record) => (
          <span className="text-slate-500">
            {String(record.orderType).toUpperCase() === "RETURN"
              ? formatValue(record.referenceOrder || record.referenceOrderId)
              : "—"}
          </span>
        ),
      },
      {
        header: "Warehouse",
        key: "warehouse",
        render: (record) => <span className="text-slate-600">{formatValue(record.warehouse)}</span>,
      },
      { header: "Total Qty", key: "totalDocumentQty", render: (row) => <DocumentQuantityCell id={row.id} getDocument={getSalesOrder} quantityField="quantity" /> },
      {
        header: "Status",
        key: "status",
        render: (record) => <Badge variant={getStatusVariant(String(record.status))}>{formatValue(record.status)}</Badge>,
      },
      {
        header: "Total",
        key: "totalAmount",
        render: (record) => <span className="font-semibold text-slate-700">{formatCurrency(record.totalAmount)}</span>,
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
                  void handleSendToWorkflow(record);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-bold uppercase tracking-tight text-accent-blue transition-all hover:bg-accent-blue hover:text-white disabled:cursor-not-allowed disabled:opacity-60 hover:cursor-pointer"
                title="Submit this Sales Order for Workflow Approval"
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
                  router.push("/workflow/my-tasks");
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-bold uppercase tracking-tight text-amber-700 transition-all hover:bg-amber-100 hover:cursor-pointer"
                title="View Pending Approval in Workflow Inbox"
              >
                <span>In Workflow{record.workflowInstanceId ? ` #${record.workflowInstanceId}` : ""}</span>
                <ExternalLink size={11} />
              </button>
            );
          }

          if (["CONFIRMED", "SHIPPED", "INVOICED"].includes(status)) {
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

  useEffect(() => {
    let cancelled = false;

    async function loadRecords() {
      try {
        setLoading(true);
        setErrorMessage("");
        const result = await fetchSalesOrders({ page: currentPage, limit: itemsPerPage, search: searchTerm });
        if (!cancelled) {
          setData(result.data);
          setTotalItems(result.total);
        }
      } catch (error) {
        console.error(error);
        if (!cancelled) {
          setData([]);
          setTotalItems(0);
          setErrorMessage(error instanceof Error ? error.message : "Failed to fetch sales orders.");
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

  const goToNew = () => {
    router.push("/sales/salesorder/new");
  };

  const goToEdit = (id: number) => {
    router.push(`/sales/salesorder/${id}`);
  };

  const goToView = (id: number) => {
    router.push(`/sales/salesorder/${id}?mode=view`);
  };

  const handleDelete = async (record: SalesOrderRecord) => {
    const confirmed = window.confirm(`Delete sales order ${record.orderNo || record.id}?`);
    if (!confirmed) return;

    try {
      setErrorMessage("");
      await deleteSalesOrder(record.id);
      setReloadKey((previous) => previous + 1);
    } catch (error) {
      console.error(error);
      setErrorMessage(error instanceof Error ? error.message : "Failed to delete sales order.");
    }
  };

  const filteredData = applyListFilters(data, listFilters);

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Sales Orders</h1>
          <p className="text-xs font-medium text-slate-500">Manage standard and return sales orders with backend-confirmed order lines.</p>
        </div>

        {canCreate && (
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setBulkUploadOpen(true)}
              className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-bold uppercase text-slate-700 shadow-xs transition-all hover:border-accent-blue hover:text-accent-blue hover:cursor-pointer"
            >
              <Upload size={15} />
              Bulk Upload
            </button>
            <button
              type="button"
              onClick={goToNew}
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
            onClick={() => router.push("/workflow/my-tasks")}
            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1 text-xs font-bold uppercase text-white transition-all hover:bg-emerald-700 hover:cursor-pointer"
          >
            Open Workflow Inbox
            <ExternalLink size={12} />
          </button>
        </div>
      )}

      <ListToolbar
        actions={<CsvExportButton onExport={() => downloadDocumentLinesCsv<SalesOrderRecord>({
          filename: "sales_orders_details.csv",
          fetchPage: (page, limit) => fetchSalesOrders({ page, limit, search: searchTerm }),
          fetchDetail: getSalesOrder,
          quantityField: "quantity",
          getDocumentInfo: (r) => ({ number: r.orderNo, date: r.orderDate, party: r.customer, warehouse: r.warehouse, reference: r.referenceOrder, status: r.status, amount: r.totalAmount }),
          matches: (r) => applyListFilters([r], listFilters).length > 0,
        })} />}
        searchValue={searchTerm}
        onSearchChange={(value) => {
          setSearchTerm(value);
          setCurrentPage(1);
        }}
        searchPlaceholder="Search sales orders..."
        records={data}
        filterLabels={["Status", "Customer"]}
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
          onEdit={canEdit ? (record) => (isDraftRecord(record) ? goToEdit(record.id) : goToView(record.id)) : undefined}
          canEditRow={isDraftRecord}
          onDelete={canDelete ? handleDelete : undefined}
          canDeleteRow={isDraftRecord}
          onView={(record) => goToView(record.id)}
          onPrint={(record) => window.open(`/print/sales/order/${record.id}`, '_blank')}
        />
      )}

      <BulkUploadModal
        open={bulkUploadOpen}
        onClose={() => setBulkUploadOpen(false)}
        title="Bulk Upload Sales Orders"
        description="Creates DRAFT Sales Orders (no workflow auto-submission). Blank unitPrice auto-fills from ProductPrice based on Customer priceList."
        identifierLabel="Order Group"
        createdDocumentLabel="Order No"
        columns={[
          { name: "orderGroup", required: true },
          { name: "customerCode", required: true },
          { name: "warehouseCode", required: true },
          { name: "productSku", required: true },
          { name: "quantity", required: true },
          { name: "unitPrice" },
          { name: "orderDate" },
          { name: "salesChannel" },
          { name: "variantSku" },
          { name: "vatRate" },
          { name: "isVatInclusive" },
          { name: "lineDiscount" },
          { name: "remarks" },
        ]}
        onDownloadTemplate={downloadSalesOrderUploadTemplate}
        onUpload={(file) => uploadSalesOrdersFile(file)}
        onUploadSuccess={() => {
          setCurrentPage(1);
          setReloadKey((previous) => previous + 1);
        }}
      />
    </div>
  );
}
