"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Filter, Plus, Search, X } from "lucide-react";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Badge } from "@/components/ui/Badge";
import type { JournalEntryData } from "@/types/finance/journal";
import { deleteJournalEntry, fetchJournalEntries } from "@/services/finance/journal-entry-service";

const columns: Column<JournalEntryData>[] = [
  {
    header: "Journal",
    key: "journalNo",
    render: (record) => (
      <div className="flex flex-col">
        <span className="font-semibold leading-tight text-slate-900">{record.journalNo}</span>
        <span className="text-[11px] text-slate-500">{record.postingDate}</span>
      </div>
    ),
  },
  { header: "Reference", key: "referenceType", render: (record) => <span>{record.referenceType} · {record.referenceId}</span> },
  { header: "Status", key: "status", render: (record) => <Badge variant={record.status === "POSTED" ? "success" : record.status === "DRAFT" ? "warning" : "neutral"}>{record.status}</Badge> },
  { header: "Debit", key: "totalDebit", className: "font-semibold text-slate-700" },
  { header: "Credit", key: "totalCredit", className: "font-semibold text-slate-700" },
];

export default function JournalentryPage() {
  const router = useRouter();
  const [data, setData] = useState<JournalEntryData[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const itemsPerPage = 10;
  const permissions = ["finance-create", "finance-edit", "finance-view", "finance-delete"];
  const canCreate = permissions.includes("finance-create");
  const canEdit = permissions.includes("finance-edit");
  const canDelete = permissions.includes("finance-delete");

  const loadRecords = async (cancelled = false) => {
    try {
      setLoading(true);
      const result = await fetchJournalEntries({ page: currentPage, limit: itemsPerPage, search: searchTerm });

      if (!cancelled) {
        setData(result.data);
        setTotalItems(result.total);
      }
    } catch (error) {
      console.error(error);

      if (!cancelled) {
        setData([]);
        setTotalItems(0);
      }
    } finally {
      if (!cancelled) setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    loadRecords(cancelled);

    return () => {
      cancelled = true;
    };
  }, [currentPage, searchTerm]);

  const goToManage = (mode: "create" | "edit" | "view", item?: JournalEntryData) => {
    if (mode === "create") {
      router.push("/finance/journal-voucher/new");
      return;
    }

    if (!item) return;

    const modeQuery = mode === "view" ? "?mode=view" : "";
    router.push(`/finance/journal-voucher/${item.id}${modeQuery}`);
  };

  const handleDelete = async (item: JournalEntryData) => {
    if (!item.id) return;

    if (!confirm("Are you sure you want to delete this journal entry?")) return;

    try {
      await deleteJournalEntry(item.id);
      await loadRecords();
    } catch (error) {
      console.error("Failed to delete journal entry:", error);
    }
  };

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Journal Entry Management</h1>
          <p className="text-xs font-medium text-slate-500">Maintain manual and system journal entries.</p>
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
          placeholder="Search by journal no, reference or status..."
          className="w-full max-w-lg rounded-xl border border-slate-200 bg-white py-2.5 pl-12 pr-4 text-sm shadow-sm outline-none transition-all focus:border-accent-blue"
        />
      </div>

      <div className="mb-8 flex items-center gap-2">
        <button className="rounded-lg border border-slate-200 p-2 text-slate-500 transition-colors hover:bg-slate-50">
          <Filter size={18} />
        </button>
        <div className="flex items-center gap-2 rounded-full bg-accent-blue px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-white">
          Finance <X size={14} className="cursor-pointer" />
        </div>
        {['Status', 'Reference'].map((filter) => (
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
          onEdit={canEdit ? (record) => goToManage("edit", record) : undefined}
          onDelete={canDelete ? handleDelete : undefined}
          onView={(record) => goToManage("view", record)}
          onPrint={(record) => window.open(`/print/finance/journal-voucher/${record.id}`, '_blank')}
        />
      )}
    </div>
  );
}