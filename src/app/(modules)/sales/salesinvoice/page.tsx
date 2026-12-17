"use client";
import DocumentQuantityCell from "@/components/transactions/DocumentQuantityCell";
import CsvExportButton from "@/components/transactions/CsvExportButton";
import { downloadDocumentLinesCsv } from "@/utils/transactions/csv-export";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, RotateCcw } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import ListToolbar, { applyListFilters, type ListFilterValues } from "@/components/ui/ListToolbar";
import type { SalesInvoiceRecord } from "@/types/sales/sales-invoice";
import { createSalesInvoiceCreditMemo, deleteSalesInvoice, fetchSalesInvoices, formatInvoiceNo, postSalesInvoice } from "@/services/sales/sales-invoice-service";
import { getSalesInvoice } from "@/services/sales/sales-invoice-service";

const columns: Column<SalesInvoiceRecord>[] = [
  {
    header: "Invoice No",
    key: "invoiceNo",
    render: (record) => (
      <div className="flex flex-col">
        <span className="font-semibold leading-tight text-slate-900">{formatValue(formatInvoiceNo(record.invoiceNo, record.id))}</span>
        <span className="text-[11px] text-slate-500">{formatValue(record.invoiceDate)}</span>
        <div className="flex items-center gap-2 mt-1">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              window.open(`/print/sales/invoice/${record.id}`, '_blank');
            }}
            className="text-[11px] text-blue-600 hover:text-blue-800 hover:underline cursor-pointer"
            title="Print Standard Invoice"
          >
            Print
          </button>
          <span className="text-slate-300 text-[10px]">|</span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              window.open(`/print/sales/mushak-6-3/${record.id}`, '_blank');
            }}
            className="text-[11px] font-semibold text-emerald-700 hover:text-emerald-900 hover:underline cursor-pointer"
            title="Print Mushak 6.3 (কর চালানপত্র)"
          >
            মূসক ৬.৩
          </button>
        </div>
      </div>
    ),
  },
  {
    header: "Customer",
    key: "customer",
    render: (record) => <span className="text-slate-500">{formatValue(record.customer)}</span>,
  },
  {
    header: "Warehouse",
    key: "warehouse",
    render: (record) => <span className="text-slate-500">{formatValue(record.warehouse)}</span>,
  },
  {
    header: "Delivery Note",
    key: "deliveryNote",
    render: (record) => <span className="text-slate-500">{formatValue(record.deliveryNote)}</span>,
  },
  {
    header: "Invoice Type",
    key: "invoiceType",
    render: (record) => <span className="text-slate-500">{formatValue(record.invoiceType)}</span>,
  },
  { header: "Total Qty", key: "totalDocumentQty", render: (row) => <DocumentQuantityCell id={row.id} getDocument={getSalesInvoice} quantityField="quantity" /> },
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
];

function formatValue(value: string | number | boolean | undefined) {
  if (typeof value === "boolean") return value ? "Yes" : "No";
  return String(value ?? "—").replaceAll("_", " ");
}

function formatCurrency(value: number | undefined) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "BDT", maximumFractionDigits: 0 }).format(value ?? 0);
}

function getStatusVariant(status: string) {
  if (["ACCEPTED", "CONFIRMED", "SHIPPED", "DELIVERED", "POSTED", "PAID"].includes(status)) return "success";
  if (["SENT", "DRAFT"].includes(status)) return "blue";
  if (["EXPIRED", "REJECTED", "CANCELLED"].includes(status)) return "error";
  return "neutral";
}

export default function InvoicePage() {
  const router = useRouter();
  const [data, setData] = useState<SalesInvoiceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [listFilters, setListFilters] = useState<ListFilterValues>({});
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const itemsPerPage = 10;
  const permissions = ["sales-create", "sales-edit", "sales-view", "sales-delete"];
  const canCreate = permissions.includes("sales-create");
  const canEdit = permissions.includes("sales-edit");
  const canDelete = permissions.includes("sales-delete");

  useEffect(() => {
    let cancelled = false;

    async function loadRecords() {
      try {
        setLoading(true);
        setErrorMessage("");
        const result = await fetchSalesInvoices({ page: currentPage, limit: itemsPerPage, search: searchTerm });
        if (!cancelled) {
          setData(result.data);
          setTotalItems(result.total);
        }
      } catch (error) {
        console.error(error);
        if (!cancelled) {
          setData([]);
          setTotalItems(0);
          setErrorMessage(error instanceof Error ? error.message : "Failed to fetch sales invoices.");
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
    router.push("/sales/salesinvoice/new");
  };

  const goToEdit = (id: number) => {
    router.push(`/sales/salesinvoice/${id}`);
  };

  const goToView = (id: number) => {
    router.push(`/sales/salesinvoice/${id}?mode=view`);
  };

  async function handleDelete(item: SalesInvoiceRecord) {
    if (!canDelete) return;
    if (confirm(`Are you sure you want to delete invoice ${item.invoiceNo}?`)) {
      try {
        await deleteSalesInvoice(item.id);
        setReloadKey((k) => k + 1);
      } catch (error) {
        setErrorMessage(error instanceof Error ? error.message : "Failed to delete sales invoice.");
      }
    }
  }

  const isDraftRecord = (item?: SalesInvoiceRecord) =>
    String(item?.status || "DRAFT").toUpperCase() === "DRAFT";

  const canCreateCreditMemoRow = (item?: SalesInvoiceRecord) =>
    ["POSTED", "PAID"].includes(String(item?.status || "").toUpperCase()) &&
    String(item?.invoiceType || "").toUpperCase() !== "CREDIT_MEMO";

  async function handleCreateCreditMemo(item: SalesInvoiceRecord) {
    if (!canCreateCreditMemoRow(item)) {
      setErrorMessage("Only POSTED or PAID invoices can have a Credit Memo created.");
      return;
    }
    const label = formatInvoiceNo(item.invoiceNo, item.id);
    if (
      !confirm(
        `Create a draft Credit Memo from invoice ${label}? You can review it before posting.`,
      )
    ) {
      return;
    }
    try {
      setErrorMessage("");
      const created = await createSalesInvoiceCreditMemo(item.id);
      if (created?.id) {
        router.push(`/sales/salesinvoice/${created.id}`);
      } else {
        setReloadKey((k) => k + 1);
      }
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Failed to create credit memo.");
    }
  }

  async function handlePost(item: SalesInvoiceRecord) {
    if (!isDraftRecord(item)) {
      alert("Only DRAFT invoices can be posted.");
      return;
    }
    if (confirm(`Are you sure you want to post invoice ${item.invoiceNo}? This action cannot be undone.`)) {
      try {
        await postSalesInvoice(item.id);
        setReloadKey((k) => k + 1);
      } catch (error) {
        setErrorMessage(error instanceof Error ? error.message : "Failed to post sales invoice.");
      }
    }
  }

  const filteredData = applyListFilters(data, listFilters);

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Sales Invoices</h1>
          <p className="text-xs font-medium text-slate-500">Manage invoices and credit memos for customer deliveries.</p>
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={goToNew}
            className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700 hover:cursor-pointer"
          >
            <Plus size={16} strokeWidth={3} />
            Create new
          </button>
        )}
      </div>

      {errorMessage && (
        <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
          {errorMessage}
        </div>
      )}

      <ListToolbar
        actions={<CsvExportButton onExport={() => downloadDocumentLinesCsv<SalesInvoiceRecord>({
          filename: "sales_invoices_details.csv",
          fetchPage: (page, limit) => fetchSalesInvoices({ page, limit, search: searchTerm }),
          fetchDetail: getSalesInvoice,
          quantityField: "quantity",
          getDocumentInfo: (r) => ({ number: r.invoiceNo, date: r.invoiceDate, party: r.customer, warehouse: r.warehouse, reference: r.deliveryNote, status: r.status, amount: r.totalAmount }),
          matches: (r) => applyListFilters([r], listFilters).length > 0,
        })} />}
        searchValue={searchTerm}
        onSearchChange={(value) => {
          setSearchTerm(value);
          setCurrentPage(1);
        }}
        searchPlaceholder="Search sales invoices..."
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
          onEdit={canEdit ? (record) => goToEdit(record.id) : undefined}
          canEditRow={isDraftRecord}
          onDelete={canDelete ? handleDelete : undefined}
          canDeleteRow={isDraftRecord}
          onView={(record) => goToView(record.id)}
          onPrint={(record) => window.open(`/print/sales/invoice/${record.id}`, '_blank')}
          onMushak={(record) => window.open(`/print/sales/mushak-6-3/${record.id}`, '_blank')}
          onPost={handlePost}
          canPostRow={isDraftRecord}
          extraActions={
            canCreate
              ? [
                  {
                    label: "Create Credit Memo",
                    icon: <RotateCcw size={14} className="text-amber-600" />,
                    onClick: handleCreateCreditMemo,
                    show: canCreateCreditMemoRow,
                    className: "text-amber-700 hover:bg-amber-50",
                  },
                ]
              : undefined
          }
        />
      )}
    </div>
  );
}
