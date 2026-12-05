"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Upload } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import ListToolbar, { applyListFilters, type ListFilterValues } from "@/components/ui/ListToolbar";
import BulkUploadModal from "@/components/inventory/BulkUploadModal";
import type { BusinessPartnerRecord } from "@/types/inventory/business-partner";
import {
  deleteBusinessPartner,
  downloadBusinessPartnerUploadTemplate,
  fetchBusinessPartners,
  uploadBusinessPartnersFile,
} from "@/services/inventory/business-partner-service";

const BUSINESS_PARTNER_UPLOAD_COLUMNS = [
  { name: "code", required: true },
  { name: "name", required: true },
  { name: "partnerType" },
  { name: "role" },
  { name: "email" },
  { name: "phone" },
  { name: "mobile" },
  { name: "website" },
  { name: "vatNumber" },
  { name: "taxNumber" },
  { name: "isWithholdingEntity" },
  { name: "hasProofOfSubmissionReturn" },
  { name: "defaultTdsRate" },
  { name: "defaultVdsRate" },
  { name: "active" },
  { name: "customerGroup" },
  { name: "priceList" },
  { name: "creditLimit" },
  { name: "customerPaymentTermDays" },
  { name: "allowPartialDelivery" },
  { name: "arAccountCode" },
  { name: "supplierType" },
  { name: "leadTimeDays" },
  { name: "vendorPaymentTermDays" },
  { name: "preferredVendor" },
  { name: "apAccountCode" },
  { name: "grnClearingAccountCode" },
  { name: "remarks" },
];

const columns: Column<BusinessPartnerRecord>[] = [
  {
    header: "Code",
    key: "code",
    render: (record) => (
      <div className="flex flex-col">
        <span className="font-semibold leading-tight text-slate-900">{formatValue(record.code)}</span>
        {record.name && <span className="text-[11px] text-slate-500">{record.name}</span>}
      </div>
    ),
  },
  {
    header: "Name",
    key: "name",
    render: (record) => <span className="text-slate-500">{formatValue(record.name)}</span>,
  },
  {
    header: "Partner Type",
    key: "partnerType",
    render: (record) => <Badge variant={getBadgeVariant(record.partnerType)}>{formatValue(record.partnerType)}</Badge>,
  },
  {
    header: "Role",
    key: "role",
    render: (record) => <span className="text-slate-500">{formatValue(record.role)}</span>,
  },
  {
    header: "Mobile",
    key: "mobile",
    render: (record) => <span className="text-slate-500">{formatValue(record.mobile)}</span>,
  },
  {
    header: "Status",
    key: "active",
    render: (record) => <Badge variant={getBadgeVariant(record.active)}>{formatValue(record.active)}</Badge>,
  },
];

function getBadgeVariant(value: string | number | boolean | undefined) {
  const normalized = String(value ?? "").toLowerCase();

  if (["active", "completed", "approved", "true", "customer", "vendor", "both"].includes(normalized)) return "success" as const;
  if (["draft", "pending"].includes(normalized)) return "warning" as const;
  if (["cancelled", "inactive", "false"].includes(normalized)) return "neutral" as const;

  return "blue" as const;
}

function formatValue(value: string | number | boolean | undefined) {
  if (typeof value === "boolean") return value ? "Active" : "Inactive";
  return String(value ?? "—");
}

export default function BusinessPartnerPage() {
  const router = useRouter();
  const [data, setData] = useState<BusinessPartnerRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [listFilters, setListFilters] = useState<ListFilterValues>({});
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");
  const [uploadModalOpen, setUploadModalOpen] = useState(false);

  const itemsPerPage = 10;
  const permissions = ["inventory-create", "inventory-edit", "inventory-view", "inventory-delete"];
  const canCreate = permissions.includes("inventory-create");

  const loadRecords = useCallback(
    async (cancelled = false) => {
      try {
        setLoading(true);
        const result = await fetchBusinessPartners({ page: currentPage, limit: itemsPerPage, search: searchTerm });

        if (!cancelled) {
          setData(result.data);
          setTotalItems(result.total);
        }
      } catch (error) {
        console.error("Failed to fetch business partners:", error);

        if (!cancelled) {
          setData([]);
          setTotalItems(0);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    },
    [currentPage, searchTerm],
  );

  useEffect(() => {
    let cancelled = false;
    loadRecords(cancelled);

    return () => {
      cancelled = true;
    };
  }, [loadRecords]);

  const canEdit = permissions.includes("inventory-edit");
  const canDelete = permissions.includes("inventory-delete");

  const goToManage = (mode: "create" | "view" | "edit", item?: BusinessPartnerRecord) => {
    if (mode === "create") {
      router.push("/inventory/businesspartner/new");
      return;
    }

    if (!item?.code) return;

    router.push(`/inventory/businesspartner/${encodeURIComponent(item.code)}?mode=${mode}`);
  };

  const handleDelete = async (record: BusinessPartnerRecord) => {
    if (!record.code) return;

    if (!confirm(`Are you sure you want to delete business partner ${record.code}?`)) return;

    try {
      setErrorMessage("");
      await deleteBusinessPartner(record.code);
      await loadRecords();
    } catch (error) {
      console.error("Failed to delete business partner:", error);
      setErrorMessage(error instanceof Error ? error.message : "Failed to delete business partner.");
    }
  };

  const filteredData = applyListFilters(data, listFilters);

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Business Partner</h1>
          <p className="text-xs font-medium text-slate-500">Maintain customer, vendor and partner profile information.</p>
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
        searchPlaceholder="Search by code, name, email or phone..."
        records={data}
        filterLabels={["Status", "Partner Type"]}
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
          onView={(record) => goToManage("view", record)}
          onEdit={canEdit ? (record) => goToManage("edit", record) : undefined}
          onDelete={canDelete ? handleDelete : undefined}
          showDeleteIcon
        />
      )}

      <BulkUploadModal
        open={uploadModalOpen}
        onClose={() => setUploadModalOpen(false)}
        title="Bulk Upload Business Partners"
        description="Import customers, vendors, BIN/e-TIN tax details, and A/R or A/P setups from Excel or CSV."
        identifierLabel="Code"
        updateExistingLabel="Update existing business partners if Code already exists"
        columns={BUSINESS_PARTNER_UPLOAD_COLUMNS}
        onDownloadTemplate={downloadBusinessPartnerUploadTemplate}
        onUpload={uploadBusinessPartnersFile}
        onUploadSuccess={() => {
          void loadRecords();
        }}
      />
    </div>
  );
}
