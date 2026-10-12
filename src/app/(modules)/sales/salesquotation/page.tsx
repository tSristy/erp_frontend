"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import ListToolbar, { applyListFilters, type ListFilterValues } from "@/components/ui/ListToolbar";
import type { SalesQuotationRecord } from "@/types/sales/sales-quotation";
import {
  deleteSalesQuotation,
  fetchSalesQuotationDependencyOptions,
  fetchSalesQuotations,
} from "@/services/sales/sales-quotation-service";

function isNumeric(value: unknown): boolean {
  if (value === null || value === undefined || value === "") return false;
  return !isNaN(Number(value)) && !isNaN(parseFloat(String(value)));
}

function resolveCustomerName(record: SalesQuotationRecord, customers: Record<string, string>) {
  if (record.customer && !isNumeric(record.customer)) return record.customer;
  const id = record.customerId || record.customer;
  return customers[String(id)] || (isNumeric(record.customer) ? "—" : record.customer);
}

function resolveWarehouseName(record: SalesQuotationRecord, warehouses: Record<string, string>) {
  if (record.warehouse && !isNumeric(record.warehouse)) return record.warehouse;
  const id = record.warehouseId || record.warehouse;
  return warehouses[String(id)] || (isNumeric(record.warehouse) ? "—" : record.warehouse);
}

const columns: Column<SalesQuotationRecord>[] = [
  {
    header: "Quotation No",
    key: "quotationNo",
    render: (record) => (
      <span className="font-semibold leading-tight text-slate-900">{formatValue(record.quotationNo)}</span>
    ),
  },
  {
    header: "Quotation Date",
    key: "quotationDate",
    render: (record) => <span className="font-medium text-slate-600">{formatValue(record.quotationDate)}</span>,
  },
  {
    header: "Customer Name",
    key: "customer",
    render: (record) => <span className="font-semibold text-slate-800">{formatValue(record.customer)}</span>,
  },
  {
    header: "Warehouse Name",
    key: "warehouse",
    render: (record) => <span className="font-medium text-slate-600">{formatValue(record.warehouse)}</span>,
  },
  {
    header: "Valid Until",
    key: "validUntil",
    render: (record) => <span className="text-slate-500">{formatValue(record.validUntil)}</span>,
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

export default function QuotationPage() {
  const router = useRouter();
  const [data, setData] = useState<SalesQuotationRecord[]>([]);
  const [optionsMap, setOptionsMap] = useState<{ customers: Record<string, string>; warehouses: Record<string, string> }>({
    customers: {},
    warehouses: {},
  });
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
    async function loadOptions() {
      try {
        const { customers, warehouses } = await fetchSalesQuotationDependencyOptions();
        const cMap: Record<string, string> = {};
        customers.forEach((c) => {
          const clean = c.label.replace(/\s*\([^)]*\)$/, "").trim();
          cMap[String(c.value)] = clean || c.label;
        });
        const wMap: Record<string, string> = {};
        warehouses.forEach((w) => {
          const clean = w.label.replace(/\s*\([^)]*\)$/, "").trim();
          wMap[String(w.value)] = clean || w.label;
        });
        setOptionsMap({ customers: cMap, warehouses: wMap });
      } catch (err) {
        console.error("Failed to load quotation options:", err);
      }
    }
    void loadOptions();
  }, []);

  useEffect(() => {
    if (Object.keys(optionsMap.customers).length === 0 && Object.keys(optionsMap.warehouses).length === 0) return;
    setData((previous) =>
      previous.map((record) => ({
        ...record,
        customer: resolveCustomerName(record, optionsMap.customers),
        warehouse: resolveWarehouseName(record, optionsMap.warehouses),
      }))
    );
  }, [optionsMap]);

  useEffect(() => {
    let cancelled = false;

    async function loadRecords() {
      try {
        setLoading(true);
        setErrorMessage("");
        const result = await fetchSalesQuotations({ page: currentPage, limit: itemsPerPage, search: searchTerm });
        if (!cancelled) {
          const enriched = result.data.map((record) => ({
            ...record,
            customer: resolveCustomerName(record, optionsMap.customers),
            warehouse: resolveWarehouseName(record, optionsMap.warehouses),
          }));
          setData(enriched);
          setTotalItems(result.total);
        }
      } catch (error) {
        console.error(error);
        if (!cancelled) {
          setData([]);
          setTotalItems(0);
          setErrorMessage(error instanceof Error ? error.message : "Failed to fetch sales quotations.");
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
    router.push("/sales/salesquotation/new");
  };

  const goToEdit = (id: number) => {
    router.push(`/sales/salesquotation/${id}`);
  };

  const goToView = (id: number) => {
    router.push(`/sales/salesquotation/${id}?mode=view`);
  };

  const handleDelete = async (record: SalesQuotationRecord) => {
    const confirmed = window.confirm(`Delete sales quotation ${record.quotationNo || record.id}?`);
    if (!confirmed) return;

    try {
      setErrorMessage("");
      await deleteSalesQuotation(record.id);
      setReloadKey((previous) => previous + 1);
    } catch (error) {
      console.error(error);
      setErrorMessage(error instanceof Error ? error.message : "Failed to delete sales quotation.");
    }
  };

  const filteredData = applyListFilters(data, listFilters);

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Sales Quotations</h1>
          <p className="text-xs font-medium text-slate-500">Manage customer quotation records before order confirmation.</p>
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
        searchValue={searchTerm}
        onSearchChange={(value) => {
          setSearchTerm(value);
          setCurrentPage(1);
        }}
        searchPlaceholder="Search sales quotations..."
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
        />
      )}
    </div>
  );
}
