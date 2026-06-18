"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import type { ManufacturingOrderFormData } from "@/services/production/production-service";
import { findManufacturingFormData, productionSelectOptions } from "@/services/production/production-service";

const columns: Column<ManufacturingOrderFormData>[] = [
  {
    header: "Order No",
    key: "orderNo",
    render: (record) => (
      <div className="flex flex-col">
        <span className="font-semibold leading-tight text-slate-900">{record.orderNo}</span>
        <span className="text-[11px] text-slate-500">{record.orderDate}</span>
      </div>
    ),
  },
  {
    header: "Finished Good",
    key: "finishedGoodId",
    render: (record) => <span className="font-semibold text-indigo-700">{productionSelectOptions.finishedGoods.find(f => f.value === record.finishedGoodId)?.label || record.finishedGoodId}</span>,
  },
  {
    header: "Status",
    key: "status",
    render: (record) => <Badge variant={getStatusVariant(record.status)}>{record.status}</Badge>,
  },
  {
    header: "Planned Qty",
    key: "plannedQuantity",
    render: (record) => <span className="text-slate-600 font-medium">{record.plannedQuantity}</span>,
  },
  {
    header: "Produced Qty",
    key: "producedQuantity",
    render: (record) => <span className="text-green-600 font-bold">{record.producedQuantity}</span>,
  },
];

function getStatusVariant(status: string) {
  if (status === "COMPLETED") return "success";
  if (status === "IN_PROGRESS") return "blue";
  if (status === "CANCELLED") return "error";
  return "neutral";
}

export default function ManufacturingOrdersPage() {
  const router = useRouter();
  const [data, setData] = useState<ManufacturingOrderFormData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setTimeout(() => {
      setData([findManufacturingFormData("100"), { ...findManufacturingFormData("101"), status: "IN_PROGRESS", producedQuantity: 0 }]);
      setLoading(false);
    }, 500);
  }, []);

  const goToManage = (mode: "create" | "edit" | "view", id?: number) => {
    const params = new URLSearchParams({ mode });
    if (id) params.set("id", String(id));
    router.push("/production/manufacturing/manage?" + params.toString());
  };

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Kitchen Production (Manufacturing)</h1>
          <p className="text-xs font-medium text-slate-500">Manage daily FG and SFG kitchen manufacturing orders.</p>
        </div>

        <button
          type="button"
          onClick={() => goToManage("create")}
          className="flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2 text-xs font-bold uppercase text-white shadow-sm transition-all hover:bg-indigo-700"
        >
          <Plus size={16} strokeWidth={3} />
          New Order
        </button>
      </div>

      {loading ? (
        <div className="py-5"><div className="z-50 h-1 w-full bg-gray-200"><div className="h-full bg-indigo-100 animate-pulse" /></div></div>
      ) : (
        <DataTable
          columns={columns}
          data={data}
          currentPage={1}
          totalPages={1}
          onPageChange={() => {}}
          totalItems={2}
          itemsPerPage={10}
          onEdit={(record) => goToManage("edit", record.id)}
          onView={(record) => goToManage("view", record.id)}
        />
      )}
    </div>
  );
}
