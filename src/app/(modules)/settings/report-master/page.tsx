"use client";

import React, { useEffect, useState } from "react";
import { fetchReportMasters, deleteReportMaster } from "@/services/report-engine/report-master-service";
import { DataTable, type Column } from "@/components/ui/DataTable";
import ListToolbar from "@/components/ui/ListToolbar";
import Link from "next/link";
import { Plus, Edit2, Trash2 } from "lucide-react";
import { ReportMasterFormData } from "@/types/report-engine/report-master";

export default function ReportMasterListPage() {
  const [data, setData] = useState<ReportMasterFormData[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");
  const itemsPerPage = 10;
  
  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setDebouncedSearchTerm(searchTerm.trim());
      setCurrentPage(1);
    }, 350);
    return () => window.clearTimeout(timeoutId);
  }, [searchTerm]);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetchReportMasters({
        page: currentPage,
        limit: itemsPerPage,
        search: debouncedSearchTerm
      });
      setData(res.data);
      setTotalItems(res.total);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [currentPage, debouncedSearchTerm]);

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this report definition?")) return;
    try {
      await deleteReportMaster(id);
      loadData();
    } catch (err: any) {
      alert(err.message || "Failed to delete");
    }
  };

  const columns: Column<ReportMasterFormData>[] = [
    { header: "Code", key: "code", render: (item) => <span className="font-mono text-sm font-bold text-accent-blue">{item.code}</span> },
    { header: "Title", key: "title", render: (item) => <span className="font-semibold text-slate-900">{item.title}</span> },
    { header: "Group", key: "rptGroup" },
    { header: "Active", key: "isActive", render: (item) => (
      <span className={`px-2 py-1 rounded-md text-xs font-bold ${item.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
        {item.isActive ? "Yes" : "No"}
      </span>
    )},
    {
      header: "Actions",
      key: "id",
      render: (item) => (
        <div className="flex gap-2">
          <Link 
            href={`/report-engine/viewer?reportCode=${item.code}&reportName=${encodeURIComponent(item.title)}`} 
            title="Preview Report"
            target="_blank"
            rel="noopener noreferrer"
            className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
          </Link>
          <Link href={`/settings/report-master/${item.id}`} className="p-1.5 text-slate-400 hover:text-accent-blue hover:bg-blue-50 rounded-lg transition-colors">
            <Edit2 size={16} />
          </Link>
          <button onClick={() => handleDelete(item.id!)} className="erp-delete-icon-button">
            <Trash2 size={16} />
          </button>
        </div>
      ),
    },
  ];

  const paginatedData = data;
  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));

  return (
    <div className="min-h-screen bg-slate-50 p-8 font-sans">
      <div className="mx-auto max-w-7xl">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Report Definitions</h1>
            <p className="mt-1 text-sm font-medium text-slate-500">Manage report SQL queries and parameters</p>
          </div>
          <Link 
            href="/settings/report-master/new"
            className="flex items-center gap-2 rounded-xl bg-accent-blue px-6 py-2.5 text-sm font-bold text-white shadow-md shadow-accent-blue/20 hover:bg-blue-700 transition-all"
          >
            <Plus size={18} /> New Report
          </Link>
        </div>

                <ListToolbar
          searchValue={searchTerm}
          onSearchChange={(value) => {
            setSearchTerm(value);
            setCurrentPage(1);
          }}
          searchPlaceholder="Search reports by code, title..."
        />

        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
          {loading ? (
            <div className="p-12 flex justify-center">
              <div className="w-6 h-6 border-2 border-slate-300 border-t-accent-blue rounded-full animate-spin"></div>
            </div>
          ) : (
            <DataTable
              columns={columns}
              data={paginatedData}
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
              totalItems={totalItems}
              itemsPerPage={itemsPerPage}
            />
          )}
        </div>
      </div>
    </div>
  );
}
