"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search } from "lucide-react";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { api } from "@/utils/api.service";

import Link from "next/link";

const columns: Column<any>[] = [
  { header: "ID", key: "id", render: (record) => <span className="font-mono text-xs font-semibold text-slate-500">#{record.id}</span> },
  { header: "Customer ID", key: "customer", render: (record) => <span className="font-medium text-slate-700">{record.customer?.id || record.customerId || "N/A"}</span> },
  { header: "Product ID", key: "product", render: (record) => <span className="font-medium text-slate-700">{record.registeredProduct?.id || record.registeredProductId || "N/A"}</span> },
  { header: "Description", key: "issueDescription", render: (record) => <span className="font-semibold text-slate-900">{String(record.issueDescription || "").substring(0, 30)}...</span> },
  { header: "Priority", key: "priority", render: (record) => (
    <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
      record.priority === "CRITICAL" ? "bg-red-100 text-red-700" :
      record.priority === "HIGH" ? "bg-orange-100 text-orange-700" :
      "bg-slate-100 text-slate-700"
    }`}>{record.priority}</span>
  ) },
  { header: "Status", key: "status", render: (record) => <span className="text-sm font-bold text-slate-700">{record.status}</span> },
  { header: "Action", key: "action", render: (record) => (
      <Link href={`/service-crm/servicerequests/manage?mode=edit&id=${record.id}`} className="text-indigo-600 hover:text-indigo-800 font-bold text-sm">
        Edit
      </Link>
    ) 
  },
];

export default function ServicerequestsPage() {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState("");
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const response = await api.get("/api/v1/crm/service/service-requests");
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
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Service Requests</h1>
          <p className="text-xs font-medium text-slate-500">Track and resolve customer service tickets.</p>
        </div>

        <button onClick={() => router.push("/service-crm/servicerequests/manage?mode=create")} className="flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2 text-xs font-bold uppercase text-white shadow-sm transition-all hover:bg-indigo-700">
          <Plus size={16} strokeWidth={3} />
          Create New
        </button>
      </div>

      <div className="relative mb-6">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search Service Requests..."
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
