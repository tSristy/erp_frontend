"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search } from "lucide-react";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { api } from "@/utils/api.service";

import Link from "next/link";

const columns: Column<any>[] = [
  { header: "ID", key: "id", render: (record) => <span className="font-mono text-xs font-semibold text-slate-500">#{record.id}</span> },
  { header: "Name", key: "name", render: (record) => <span className="font-semibold text-slate-900">{record.name}</span> },
  { header: "Lead ID", key: "lead", render: (record) => <span className="text-slate-600">{record.lead?.id || record.leadId || '-'}</span> },
  { header: "Customer ID", key: "customer", render: (record) => <span className="text-slate-600">{record.customer?.id || record.customerId || '-'}</span> },
  { header: "Amount", key: "amount", render: (record) => <span className="text-slate-600">{record.amount != null ? `$${Number(record.amount).toFixed(2)}` : '-'}</span> },
  { header: "Close Date", key: "expectedCloseDate", render: (record) => <span className="text-slate-600">{record.expectedCloseDate ? new Date(record.expectedCloseDate).toLocaleDateString() : '-'}</span> },
  { 
    header: "Stage", 
    key: "stage", 
    render: (record) => (
      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-slate-100 text-slate-800">
        {record.stage}
      </span>
    )
  },
  {
    header: "Action",
    key: "action",
    render: (record) => (
      <div className="flex items-center gap-3">
        <Link href={`/sales-crm/opportunities/${record.id}`} className="text-indigo-600 hover:text-indigo-900 text-xs font-semibold">
          Edit
        </Link>
      </div>
    )
  }
];

export default function OpportunitiesPage() {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState("");
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const response = await api.get("/api/v1/crm/sales/opportunities");
        if (response.success) {
          setData(response.data || []);
        } else {
          console.error("Failed to fetch:", response.message);
        }
      } catch (error) {
        console.error("Error fetching data:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Opportunities</h1>
          <p className="text-xs font-medium text-slate-500">Track sales opportunities and deal stages.</p>
        </div>

        <button onClick={() => router.push("/sales-crm/opportunities/manage?mode=create")} className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700 hover:cursor-pointer"
                                        >
                                          <Plus size={16} strokeWidth={3} />
                                          Create new
        </button>
      </div>

      <div className="relative mb-6">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search Opportunities..."
          className="w-full max-w-lg rounded-xl border border-slate-200 bg-white py-2.5 pl-12 pr-4 text-sm outline-none transition-all focus:border-slate-400"
        />
      </div>

      {loading ? (
        <div className="flex justify-center p-10"><div className="animate-spin h-6 w-6 border-2 border-indigo-600 border-t-transparent rounded-full"></div></div>
      ) : (
        <DataTable
          columns={columns}
          data={data}
          currentPage={1}
          totalPages={1}
          onPageChange={() => {}}
          totalItems={data.length}
          itemsPerPage={10}
        />
      )}
    </div>
  );
}
