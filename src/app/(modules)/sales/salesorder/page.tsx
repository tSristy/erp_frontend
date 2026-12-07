"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Upload } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import ListToolbar, { applyListFilters, type ListFilterValues } from "@/components/ui/ListToolbar";
import BulkUploadModal from "@/components/inventory/BulkUploadModal";
import type { SalesOrderRecord } from "@/types/sales/sales-order";
import {
  deleteSalesOrder,
  downloadSalesOrderUploadTemplate,
  fetchSalesOrders,
  uploadSalesOrdersFile,
} from "@/services/sales/sales-order-service";

function formatOrderNo(orderNo: string | undefined, id: number): string {
  if (orderNo && orderNo.trim() && !/^\d+$/.test(orderNo.trim())) {
    return orderNo.trim();
  }
  const numericId = orderNo && /^\d+$/.test(orderNo.trim()) ? Number(orderNo.trim()) : id;
  return `SO-${String(numericId).padStart(5, "0")}`;
}

const columns: Column<SalesOrderRecord>[] = [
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

export default function OrderPage() {
  const router = useRouter();
  const [data, setData] = useState<SalesOrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [listFilters, setListFilters] = useState<ListFilterValues>({});
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [bulkUploadOpen, setBulkUploadOpen] = useState(false);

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

      <ListToolbar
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
          onEdit={canEdit ? (record) => goToEdit(record.id) : undefined}
          onDelete={canDelete ? handleDelete : undefined}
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
