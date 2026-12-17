"use client";
import CsvExportButton from "@/components/transactions/CsvExportButton";
import { downloadProductsCsv } from "@/utils/transactions/csv-export";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Upload } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import ListToolbar, { applyListFilters, type ListFilterValues } from "@/components/ui/ListToolbar";
import BulkUploadModal from "@/components/inventory/BulkUploadModal";
import type { ProductRecord } from "@/types/inventory/product";
import {
  deleteProduct,
  downloadProductUploadTemplate,
  fetchProducts,
  uploadProductsFile,
} from "@/services/inventory/product-service";

const PRODUCT_UPLOAD_COLUMNS = [
  { name: "sku" },
  { name: "name", required: true },
  { name: "productType" },
  { name: "categoryCode" },
  { name: "brandCode" },
  { name: "baseUomCode" },
  { name: "costingMethod" },
  { name: "costPrice" },
  { name: "retailPrice" },
  { name: "wholesalePrice" },
  { name: "currency" },
  { name: "isVatInclusive" },
  { name: "taxCode" },
  { name: "inventoryItem" },
  { name: "purchasable" },
  { name: "saleable" },
  { name: "isBatchManaged" },
  { name: "isSerialManaged" },
  { name: "inventoryAccountCode" },
  { name: "cogsAccountCode" },
  { name: "salesAccountCode" },
];

const columns: Column<ProductRecord>[] = [
  {
    header: "SKU",
    key: "sku",
    render: (record) => (
      <div className="flex flex-col">
        <span className="font-semibold leading-tight text-slate-900">{formatValue(record.sku)}</span>
        {record.name && <span className="text-[11px] text-slate-500">{record.name}</span>}
      </div>
    ),
  },
  {
    header: "Type",
    key: "productType",
    render: (record) => <Badge variant="blue">{formatValue(record.productType)}</Badge>,
  },
  {
    header: "Category",
    key: "category",
    render: (record) => <span className="text-slate-500">{formatValue(record.category)}</span>,
  },
  {
    header: "Base UOM",
    key: "baseUom",
    render: (record) => <span className="text-slate-500">{formatValue(record.baseUom)}</span>,
  },
  {
    header: "Status",
    key: "active",
    render: (record) => (
      <Badge variant={record.active ? "success" : "neutral"}>
        {record.active ? "Active" : "Inactive"}
      </Badge>
    ),
  },
];

function formatValue(value: string | number | boolean | undefined | null) {
  if (typeof value === "boolean") return value ? "Yes" : "No";
  return String(value ?? "—");
}

export default function ProductPage() {
  const router = useRouter();
  const [data, setData] = useState<ProductRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [listFilters, setListFilters] = useState<ListFilterValues>({});
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const requestIdRef = useRef(0);

  const itemsPerPage = 10;
  const searchDebounceMs = 350;
  const permissions = ["inventory-create", "inventory-edit", "inventory-view", "inventory-delete"];
  const canCreate = permissions.includes("inventory-create");
  const canEdit = permissions.includes("inventory-edit");
  const canDelete = permissions.includes("inventory-delete");

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setDebouncedSearchTerm(searchTerm.trim());
      setCurrentPage(1);
    }, searchDebounceMs);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [searchTerm]);

  const loadRecords = useCallback(async () => {
    const requestId = ++requestIdRef.current;

    try {
      setLoading(true);
      setErrorMessage("");

      const result = await fetchProducts({
        page: currentPage,
        limit: itemsPerPage,
        search: debouncedSearchTerm,
      });

      if (requestId !== requestIdRef.current) {
        return;
      }

      setData(result.data);
      setTotalItems(result.total);
    } catch (error) {
      if (requestId !== requestIdRef.current) {
        return;
      }

      console.error("Failed to load products:", error);
      setData([]);
      setTotalItems(0);
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Failed to load products.",
      );
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [currentPage, debouncedSearchTerm]);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  const goToManage = (mode: "create" | "edit" | "view", id?: string | number) => {
    if (mode === "create") {
      router.push("/inventory/product/new");
      return;
    }
    if (!id) return;
    router.push(`/inventory/product/${id}${mode === "view" ? "?mode=view" : ""}`);
  };

  const handleDelete = async (record: ProductRecord) => {
    if (!window.confirm(`Delete product ${record.name || record.sku}?`)) return;

    try {
      await deleteProduct(record.id);
      await loadRecords();
    } catch (error) {
      console.error("Failed to delete product:", error);
      setErrorMessage(error instanceof Error ? error.message : "Failed to delete product.");
    }
  };

  const filteredData = applyListFilters(data, listFilters);

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Product Management</h1>
          <p className="text-xs font-medium text-slate-500">Maintain product master data, pricing, inventory and supplier setup.</p>
        </div>

        {canCreate && (
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setUploadModalOpen(true)}
              className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-bold uppercase text-slate-700 shadow-xs transition-all hover:border-accent-blue hover:text-accent-blue hover:cursor-pointer"
            >
              <Upload size={15} />
              Bulk Upload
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

      <ListToolbar
        actions={<CsvExportButton onExport={() => downloadProductsCsv({
          filename: "products_details.csv",
          fetchPage: (page, limit) => fetchProducts({ page, limit, search: debouncedSearchTerm }),
          matches: (r) => applyListFilters([r as unknown as ProductRecord], listFilters).length > 0,
        })} />}
        searchValue={searchTerm}
        onSearchChange={(value) => {
          setSearchTerm(value);
          setCurrentPage(1);
        }}
        searchPlaceholder="Search by SKU, name or type..."
        records={data}
        filterLabels={["Status", "Category"]}
        filterValues={listFilters}
        onFilterChange={(values) => {
          setListFilters(values);
          setCurrentPage(1);
        }}
      />

      {errorMessage && (
        <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
          {errorMessage}
        </div>
      )}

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
          onEdit={canEdit ? (record) => goToManage("edit", record.id) : undefined}
          onDelete={canDelete ? handleDelete : undefined}
          onView={(record) => goToManage("view", record.id)}
        />
      )}

      <BulkUploadModal
        open={uploadModalOpen}
        onClose={() => setUploadModalOpen(false)}
        title="Bulk Upload Products"
        description="Import multiple products with categories, brands, UOMs, pricing, and tax settings from Excel or CSV."
        identifierLabel="SKU"
        updateExistingLabel="Update existing products if SKU already exists"
        columns={PRODUCT_UPLOAD_COLUMNS}
        onDownloadTemplate={downloadProductUploadTemplate}
        onUpload={uploadProductsFile}
        onUploadSuccess={() => {
          void loadRecords();
        }}
      />
    </div>
  );
}
