"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Filter, Plus, Search, X } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import type { BusinessPartnerRecord } from "@/types/inventory/business-partner";
import { fetchBusinessPartners } from "@/services/inventory/business-partner-service";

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
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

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

  const goToManage = (mode: "create" | "view" | "edit", item?: BusinessPartnerRecord) => {
    if (mode === "create") {
      router.push("/inventory/businesspartner/new");
      return;
    }

    if (!item?.code) return;

    router.push(`/inventory/businesspartner/${encodeURIComponent(item.code)}?mode=${mode}`);
  };

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Business Partner</h1>
          <p className="text-xs font-medium text-slate-500">Maintain customer, vendor and partner profile information.</p>
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={() => goToManage("create")}
            className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700 hover:cursor-pointer"
          >
            <Plus size={16} strokeWidth={3} />
            Create new
          </button>
        )}
      </div>

      <div className="relative mb-6">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
        <input
          type="text"
          value={searchTerm}
          onChange={(event) => {
            setSearchTerm(event.target.value);
            setCurrentPage(1);
          }}
          placeholder="Search by code, name, email or phone..."
          className="w-full max-w-lg rounded-xl border border-slate-200 bg-white py-2.5 pl-12 pr-4 text-sm shadow-sm outline-none transition-all focus:border-accent-blue"
        />
      </div>

      <div className="mb-8 flex items-center gap-2">
        <button className="rounded-lg border border-slate-200 p-2 text-slate-500 transition-colors hover:bg-slate-50">
          <Filter size={18} />
        </button>
        <div className="flex items-center gap-2 rounded-full bg-accent-blue px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide text-white">
          Active <X size={14} className="cursor-pointer" />
        </div>
        {["Status", "Partner Type"].map((filter) => (
          <button
            key={filter}
            className="flex items-center gap-2 rounded-full border border-slate-200 px-4 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50"
          >
            {filter} <ChevronDown size={14} />
          </button>
        ))}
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
          onView={(record) => goToManage("view", record)}
          onEdit={canEdit ? (record) => goToManage("edit", record) : undefined}
        />
      )}
    </div>
  );
}
