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
import type { DeliveryRecord } from "@/types/sales/delivery";
import { confirmDelivery, createDeliveryReturn, deleteDelivery, fetchDeliveries } from "@/services/sales/delivery-service";
import { getDelivery } from "@/services/sales/delivery-service";

function formatDeliveryNo(deliveryNo: string | undefined, id: number): string {
  if (deliveryNo && deliveryNo.trim() && !/^\d+$/.test(deliveryNo.trim())) {
    return deliveryNo.trim();
  }
  const numericId = deliveryNo && /^\d+$/.test(deliveryNo.trim()) ? Number(deliveryNo.trim()) : id;
  return `DN-${String(numericId).padStart(5, "0")}`;
}

const columns: Column<DeliveryRecord>[] = [
  {
    header: "Delivery No",
    key: "deliveryNo",
    render: (record) => (
      <div className="flex flex-col">
        <span className="font-semibold leading-tight text-slate-900">{formatDeliveryNo(record.deliveryNo, record.id)}</span>
        <span className="text-[11px] text-slate-500">{formatValue(record.deliveryDate)}</span>
      </div>
    ),
  },
  {
    header: "Sales Order",
    key: "salesOrder",
    render: (record) => <span className="text-slate-500">{formatValue(record.salesOrder)}</span>,
  },
  {
    header: "Customer",
    key: "customer",
    render: (record) => <span className="font-medium text-slate-700">{formatValue(record.customer)}</span>,
  },
  {
    header: "Warehouse",
    key: "warehouse",
    render: (record) => <span className="text-slate-600">{formatValue(record.warehouse)}</span>,
  },
  {
    header: "Delivery Type",
    key: "deliveryType",
    render: (record) => <span className="text-slate-500">{formatValue(record.deliveryType)}</span>,
  },
  { header: "Total Qty", key: "totalDocumentQty", render: (row) => <DocumentQuantityCell id={row.id} getDocument={getDelivery} quantityField="quantity" /> },
  {
    header: "Status",
    key: "status",
    render: (record) => <Badge variant={getStatusVariant(String(record.status))}>{formatValue(record.status)}</Badge>,
  },
];

function formatValue(value: string | number | boolean | undefined) {
  if (typeof value === "boolean") return value ? "Yes" : "No";
  return String(value ?? "—").replaceAll("_", " ");
}

function getStatusVariant(status: string) {
  if (["ACCEPTED", "CONFIRMED", "SHIPPED", "DELIVERED", "POSTED", "PAID"].includes(status)) return "success";
  if (["SENT", "DRAFT"].includes(status)) return "blue";
  if (["EXPIRED", "REJECTED", "CANCELLED"].includes(status)) return "error";
  return "neutral";
}

export default function DeliveryNotePage() {
  const router = useRouter();
  const [data, setData] = useState<DeliveryRecord[]>([]);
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
        const result = await fetchDeliveries({ page: currentPage, limit: itemsPerPage, search: searchTerm });
        if (!cancelled) {
          setData(result.data);
          setTotalItems(result.total);
        }
      } catch (error) {
        console.error(error);
        if (!cancelled) {
          setData([]);
          setTotalItems(0);
          setErrorMessage(error instanceof Error ? error.message : "Failed to fetch deliveries.");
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

  const isDraftRecord = (record?: DeliveryRecord) =>
    String(record?.status || "DRAFT").toUpperCase() === "DRAFT";

  const canCreateReturnRow = (record?: DeliveryRecord) =>
    String(record?.status || "").toUpperCase() === "SHIPPED" &&
    String(record?.deliveryType || "").toUpperCase() !== "INBOUND_RETURN";

  const goToNew = () => {
    router.push("/sales/deliverynote/new");
  };

  const goToEdit = (record: DeliveryRecord) => {
    if (!isDraftRecord(record)) {
      router.push(`/sales/deliverynote/${record.id}?mode=view`);
      return;
    }
    router.push(`/sales/deliverynote/${record.id}`);
  };

  const goToView = (id: number) => {
    router.push(`/sales/deliverynote/${id}?mode=view`);
  };

  const handleDelete = async (record: DeliveryRecord) => {
    if (!isDraftRecord(record)) {
      setErrorMessage("Only DRAFT delivery notes can be deleted. Create a Sales Return for SHIPPED deliveries.");
      return;
    }
    const confirmed = window.confirm(`Delete delivery ${record.deliveryNo || record.id}?`);
    if (!confirmed) return;

    try {
      setErrorMessage("");
      await deleteDelivery(record.id);
      setReloadKey((previous) => previous + 1);
    } catch (error) {
      console.error(error);
      setErrorMessage(error instanceof Error ? error.message : "Failed to delete delivery.");
    }
  };

  const handlePost = async (record: DeliveryRecord) => {
    if (!isDraftRecord(record)) {
      setErrorMessage("Only DRAFT delivery notes can be posted.");
      return;
    }
    const confirmed = window.confirm(
      `Post delivery ${record.deliveryNo || record.id}? This will update stock balances and post accounting entries.`,
    );
    if (!confirmed) return;

    try {
      setErrorMessage("");
      await confirmDelivery(record.id);
      setReloadKey((previous) => previous + 1);
    } catch (error) {
      console.error(error);
      setErrorMessage(error instanceof Error ? error.message : "Failed to post delivery.");
    }
  };

  const handleCreateReturn = async (record: DeliveryRecord) => {
    if (!canCreateReturnRow(record)) {
      setErrorMessage("Only SHIPPED outbound delivery notes can be returned.");
      return;
    }
    const label = formatDeliveryNo(record.deliveryNo, record.id);
    const confirmed = window.confirm(
      `Create a draft Inbound Return Delivery from ${label}? You can review or adjust quantities before posting.`,
    );
    if (!confirmed) return;

    try {
      setErrorMessage("");
      const created = await createDeliveryReturn(record.id);
      if (created?.id) {
        router.push(`/sales/deliverynote/${created.id}`);
      } else {
        setReloadKey((previous) => previous + 1);
      }
    } catch (error) {
      console.error(error);
      setErrorMessage(error instanceof Error ? error.message : "Failed to create delivery return.");
    }
  };

  const filteredData = applyListFilters(data, listFilters);

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Delivery Notes</h1>
          <p className="text-xs font-medium text-slate-500">Manage delivery documents generated from sales orders.</p>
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
        actions={<CsvExportButton onExport={() => downloadDocumentLinesCsv<DeliveryRecord>({
          filename: "delivery_notes_details.csv",
          fetchPage: (page, limit) => fetchDeliveries({ page, limit, search: searchTerm }),
          fetchDetail: getDelivery,
          quantityField: "quantity",
          getDocumentInfo: (r) => ({ number: r.deliveryNo, date: r.deliveryDate, party: r.customer, warehouse: r.warehouse, reference: r.salesOrder, status: r.status }),
          matches: (r) => applyListFilters([r], listFilters).length > 0,
        })} />}
        searchValue={searchTerm}
        onSearchChange={(value) => {
          setSearchTerm(value);
          setCurrentPage(1);
        }}
        searchPlaceholder="Search deliveries..."
        records={data}
        filterLabels={["Status", "Customer", "Warehouse"]}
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
          onEdit={canEdit ? (record) => goToEdit(record) : undefined}
          canEditRow={isDraftRecord}
          onDelete={canDelete ? handleDelete : undefined}
          canDeleteRow={isDraftRecord}
          onView={(record) => goToView(record.id)}
          onPost={canEdit ? handlePost : undefined}
          canPostRow={isDraftRecord}
          extraActions={
            canCreate
              ? [
                  {
                    label: "Create Return",
                    icon: <RotateCcw size={14} className="text-amber-600" />,
                    onClick: handleCreateReturn,
                    show: canCreateReturnRow,
                    className: "text-amber-700 hover:bg-amber-50",
                  },
                ]
              : undefined
          }
          onPrint={(record) => window.open(`/print/sales/delivery/${record.id}`, '_blank')}
        />
      )}
    </div>
  );
}
