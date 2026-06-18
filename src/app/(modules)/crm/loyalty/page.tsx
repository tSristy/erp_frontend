"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Users } from "lucide-react";
import { DataTable, type Column } from "@/components/ui/DataTable";
import type { LoyaltyProfileFormData } from "@/services/crm/crm-service";
import { crmMockData } from "@/services/crm/crm-service";

const columns: Column<LoyaltyProfileFormData>[] = [
  {
    header: "Customer",
    key: "customerName",
    render: (record) => (
      <div className="flex flex-col">
        <span className="font-semibold leading-tight text-slate-900">{record.customerName}</span>
        <span className="text-[11px] text-slate-500">{record.customerId}</span>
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
  const [data, setData] = useState<LoyaltyProfileFormData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setTimeout(() => {
      setData(crmMockData.profiles);
      setLoading(false);
    }, 500);
  }, []);

  const goToView = (id: number) => {
    router.push(`/crm/loyalty/${id}`);
  };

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
      ) : (
        <DataTable
          columns={columns}
          data={data}
          currentPage={1}
          totalPages={1}
          onPageChange={() => {}}
          totalItems={data.length}
          itemsPerPage={10}
          onView={(record) => goToView(record.id)}
        />
      )}
    </div>
  );
}
