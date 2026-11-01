"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import ListToolbar from "@/components/ui/ListToolbar";
import { DataTable, type Column } from "@/components/ui/DataTable";
import type { LoyaltyProfileRecord } from "@/types/sales-crm/loyalty";
import { fetchLoyaltyProfiles } from "@/services/sales-crm/loyalty-service";

const columns: Column<LoyaltyProfileRecord>[] = [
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
    header: "Customer ID",
    key: "customer",
    render: (record) => (
      <span className="font-semibold text-slate-900">
        {record.customer?.id || record.customerId || "—"}
      </span>
    ),
  },
  {
    header: "Earned Points",
    key: "totalPointsEarned",
    render: (record) => (
      <span className="tabular-nums text-slate-600">
        {record.totalPointsEarned ?? 0}
      </span>
    ),
  },
  {
    header: "Current Points",
    key: "currentPointsBalance",
    render: (record) => (
      <span className="font-semibold tabular-nums text-slate-900">
        {record.currentPointsBalance ?? 0}
      </span>
    ),
  },
  {
    header: "Tier",
    key: "loyaltyTier",
    render: (record) => (
      <Badge
        variant={
          record.loyaltyTier === "GOLD"
            ? "warning"
            : record.loyaltyTier === "SILVER"
              ? "blue"
              : "neutral"
        }
      >
        {record.loyaltyTier || "—"}
      </Badge>
    ),
  },
];

export default function LoyaltyPage() {
  const router = useRouter();
  const [data, setData] = useState<LoyaltyProfileRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    let cancelled = false;

    fetchLoyaltyProfiles()
      .then((records) => {
        if (!cancelled) setData(records);
      })
      .catch((err) => {
        if (!cancelled) {
          setData([]);
          setError(
            err instanceof Error
              ? err.message
              : "Failed to fetch loyalty profiles.",
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const filteredData = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    if (!query) return data;
    return data.filter((record) => {
      const idText = String(record.id ?? "").toLowerCase();
      const customerText = String(
        record.customer?.name ?? record.customer?.id ?? record.customerId ?? "",
      ).toLowerCase();
      const tierText = String(record.loyaltyTier ?? "").toLowerCase();
      return (
        idText.includes(query) ||
        customerText.includes(query) ||
        tierText.includes(query)
      );
    });
  }, [data, searchTerm]);

  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredData.slice(start, start + itemsPerPage);
  }, [filteredData, currentPage]);

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between gap-6">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Loyalty
          </h1>
          <p className="text-xs font-medium text-slate-500">
            Manage customer loyalty balances and tiers.
          </p>
        </div>

        <button
          type="button"
          onClick={() => router.push("/sales-crm/loyalty/new")}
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

      <ListToolbar
        searchValue={searchTerm}
        onSearchChange={(value) => {
          setSearchTerm(value);
          setCurrentPage(1);
        }}
        searchPlaceholder="Search loyalty profiles..."
        records={filteredData}
      />

      {loading ? (
        <div className="rounded-2xl border border-slate-100 bg-white px-6 py-20 text-center text-sm text-slate-400 shadow-sm">
          Loading records...
        </div>
      ) : (
        <DataTable
          columns={columns}
          data={paginatedData}
          currentPage={currentPage}
          totalPages={Math.max(1, Math.ceil(filteredData.length / itemsPerPage))}
          onPageChange={setCurrentPage}
          totalItems={filteredData.length}
          itemsPerPage={itemsPerPage}
          onEdit={(record) => router.push(`/sales-crm/loyalty/${record.id}`)}
        />
      )}
    </div>
  );
}
