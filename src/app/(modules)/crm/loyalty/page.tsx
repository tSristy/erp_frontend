"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Users } from "lucide-react";
import { DataTable, type Column } from "@/components/ui/DataTable";
import type { LoyaltyProfileRecord } from "@/types/sales-crm/loyalty";
import { fetchLoyaltyProfiles } from "@/services/sales-crm/loyalty-service";

const columns: Column<LoyaltyProfileRecord>[] = [
  {
    header: "Customer",
    key: "customer",
    render: (record) => (
      <div className="flex flex-col">
        <span className="font-semibold leading-tight text-slate-900">{record.customer?.name || "—"}</span>
        <span className="text-[11px] text-slate-500">{record.customerId ?? record.customer?.id ?? "—"}</span>
      </div>
    ),
  },
  {
    header: "Lifetime Points",
    key: "totalPointsEarned",
    render: (record) => <span className="font-semibold text-slate-600">{record.totalPointsEarned}</span>,
  },
  {
    header: "Current Balance",
    key: "currentPointsBalance",
    render: (record) => <span className="font-bold text-indigo-600">{record.currentPointsBalance}</span>,
  },
];

export default function LoyaltyDashboardPage() {
  const router = useRouter();
  const [data, setData] = useState<LoyaltyProfileRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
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
          setError(
            err instanceof Error ? err.message : "Failed to fetch loyalty profiles.",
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

  const goToView = (id: string | number) => {
    router.push(`/crm/loyalty/${encodeURIComponent(String(id))}`);
  };

  const paginatedData = data.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center gap-4">
        <div className="bg-rose-100 p-3 rounded-xl text-rose-600">
          <Users size={24} />
        </div>
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Loyalty Program Dashboard</h1>
          <p className="text-xs font-medium text-slate-500">View enrolled customers and their reward point balances.</p>
        </div>
      </div>

      {loading ? (
        <div className="py-5"><div className="z-50 h-1 w-full bg-gray-200"><div className="h-full bg-rose-400 animate-pulse" /></div></div>
      ) : error ? (
        <div role="alert" className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
          {error}
        </div>
      ) : data.length === 0 ? (
        <div className="rounded-2xl border border-slate-100 bg-white px-6 py-20 text-center text-sm text-slate-500">
          No loyalty profiles found.
        </div>
      ) : (
        <DataTable
          columns={columns}
          data={paginatedData}
          currentPage={currentPage}
          totalPages={Math.max(1, Math.ceil(data.length / itemsPerPage))}
          onPageChange={setCurrentPage}
          totalItems={data.length}
          itemsPerPage={itemsPerPage}
          onView={(record) => goToView(record.id)}
        />
      )}
    </div>
  );
}
