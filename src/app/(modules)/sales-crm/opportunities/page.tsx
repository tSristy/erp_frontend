"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import type { OpportunityRecord } from "@/types/sales-crm/opportunity";
import { searchOpportunities } from "@/services/sales-crm/opportunity-service";

const columns: Column<OpportunityRecord>[] = [
  {
    header: "ID",
    key: "id",
    render: (record) => (
      <span className="font-mono text-xs font-semibold text-slate-500">
        #{record.id}
      </span>
    ),
  },
  {
    header: "Opportunity",
    key: "name",
    render: (record) => (
      <span className="font-semibold text-slate-900">
        {record.name || "—"}
      </span>
    ),
  },
  {
    header: "Lead",
    key: "lead",
    render: (record) => {
      const leadId = record.lead?.id ?? record.leadId;
      const leadName =
        record.leadName ||
        [record.lead?.firstName, record.lead?.lastName].filter(Boolean).join(" ") ||
        record.lead?.company;
      if (!leadId && !leadName) return <span className="text-slate-400">—</span>;
      return (
        <div className="flex flex-col">
          <span className="font-medium text-slate-800">{leadName || `Lead #${leadId}`}</span>
          {leadId && <span className="font-mono text-xs text-slate-400">ID: #{leadId}</span>}
        </div>
      );
    },
  },
  {
    header: "Customer",
    key: "customer",
    render: (record) => {
      const custId = record.customer?.id ?? record.customerId;
      const custName = record.customerName || record.customer?.name;
      if (!custId && !custName) return <span className="text-slate-400">—</span>;
      return (
        <div className="flex flex-col">
          <span className="font-medium text-slate-800">{custName || `Customer #${custId}`}</span>
          {custId && <span className="font-mono text-xs text-slate-400">ID: #{custId}</span>}
        </div>
      );
    },
  },
  {
    header: "Amount",
    key: "amount",
    render: (record) => (
      <span className="font-semibold tabular-nums text-slate-700">
        {record.amount != null ? Number(record.amount).toFixed(2) : "—"}
      </span>
    ),
  },
  {
    header: "Close Date",
    key: "expectedCloseDate",
    render: (record) => (
      <span className="text-slate-600">
        {record.expectedCloseDate
          ? new Date(record.expectedCloseDate).toLocaleDateString()
          : "—"}
      </span>
    ),
  },
  {
    header: "Stage",
    key: "stage",
    render: (record) => (
      <Badge
        variant={
          record.stage === "CLOSED_WON"
            ? "success"
            : record.stage === "CLOSED_LOST"
              ? "error"
              : record.stage === "NEGOTIATION"
                ? "warning"
                : "blue"
        }
      >
        {record.stage || "—"}
      </Badge>
    ),
  },
];

export default function OpportunitiesPage() {
  const router = useRouter();
  const [data, setData] = useState<OpportunityRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const itemsPerPage = 10;

  useEffect(() => {
    let cancelled = false;

    async function loadRecords() {
      try {
        setLoading(true);
        setError("");

        const result = await searchOpportunities({
          page: currentPage,
          limit: itemsPerPage,
          search: searchTerm,
        });

        if (!cancelled) {
          setData(result.data);
          setTotalItems(result.total);
        }
      } catch (err) {
        if (!cancelled) {
          setData([]);
          setTotalItems(0);
          setError(
            err instanceof Error
              ? err.message
              : "Failed to fetch records.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadRecords();

    return () => {
      cancelled = true;
    };
  }, [currentPage, searchTerm]);

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between gap-6">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Opportunities
          </h1>
          <p className="text-xs font-medium text-slate-500">
            Track active sales opportunities and pipeline stages.
          </p>
        </div>

        <button
          type="button"
          onClick={() => router.push("/sales-crm/opportunities/new")}
          className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700"
        >
          <Plus size={16} strokeWidth={3} />
          Create new
        </button>
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
          {error}
        </div>
      )}

      <div className="relative mb-6 max-w-lg">
        <Search
          className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
          size={18}
        />
        <input
          value={searchTerm}
          onChange={(event) => {
            setSearchTerm(event.target.value);
            setCurrentPage(1);
          }}
          placeholder="Search opportunities..."
          className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-12 pr-4 text-sm outline-none transition-all focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5"
        />
      </div>

      {loading ? (
        <div className="rounded-2xl border border-slate-100 bg-white px-6 py-20 text-center text-sm text-slate-400 shadow-sm">
          Loading records...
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
          onEdit={(record) => router.push(`/sales-crm/opportunities/${record.id}`)}
        />
      )}
    </div>
  );
}
