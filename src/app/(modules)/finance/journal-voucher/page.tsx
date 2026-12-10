"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Plus, Send } from "lucide-react";
import { DataTable, type Column } from "@/components/ui/DataTable";
import ListToolbar, { applyListFilters, type ListFilterValues } from "@/components/ui/ListToolbar";
import { Badge } from "@/components/ui/Badge";
import type { JournalEntryData } from "@/types/finance/journal";
import { deleteJournalEntry, fetchJournalEntries, postJournalEntry } from "@/services/finance/journal-entry-service";

export default function JournalentryPage() {
  const router = useRouter();
  const [data, setData] = useState<JournalEntryData[]>([]);
  const [loading, setLoading] = useState(true);
  const [postingId, setPostingId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [listFilters, setListFilters] = useState<ListFilterValues>({});
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const itemsPerPage = 10;
  const permissions = ["finance-create", "finance-edit", "finance-view", "finance-delete"];
  const canCreate = permissions.includes("finance-create");
  const canEdit = permissions.includes("finance-edit");
  const canDelete = permissions.includes("finance-delete");

  const isDraftRecord = (record?: JournalEntryData) =>
    String(record?.status || "DRAFT").toUpperCase() === "DRAFT";

  const handlePost = async (record: JournalEntryData) => {
    if (!record?.id) return;
    const label = record.journalNo || `#${record.id}`;
    if (
      !confirm(
        `Post journal entry ${label}? This will update general ledger balances and lock the voucher from editing.`,
      )
    ) {
      return;
    }

    try {
      setPostingId(String(record.id));
      setErrorMessage("");
      setSuccessMessage("");
      await postJournalEntry(record.id);
      setSuccessMessage(`Journal entry ${label} posted successfully.`);
      await loadRecords();
    } catch (error) {
      console.error("Failed to post journal entry:", error);
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to post journal entry.",
      );
    } finally {
      setPostingId(null);
    }
  };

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
    {
      header: "Posting",
      key: "id",
      render: (record) => {
        const isPostingThis = postingId === String(record.id);
        const normalizedStatus = String(record.status || "DRAFT").toUpperCase();

        if (isDraftRecord(record)) {
          return (
            <button
              type="button"
              disabled={isPostingThis}
              onClick={(e) => {
                e.stopPropagation();
                void handlePost(record);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-bold uppercase tracking-tight text-accent-blue transition-all hover:bg-accent-blue hover:text-white disabled:cursor-not-allowed disabled:opacity-60 hover:cursor-pointer"
              title="Post this Journal Entry to update GL balances"
            >
              <Send size={12} />
              {isPostingThis ? "Posting..." : "Post Journal"}
            </button>
          );
        }

        if (normalizedStatus === "POSTED") {
          return (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
              <CheckCircle2 size={13} />
              Posted
            </span>
          );
        }

        return <span className="text-xs text-slate-400">—</span>;
      },
    },
  ];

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

  const filteredData = applyListFilters(data, listFilters);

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

      {errorMessage && (
        <div className="mb-4 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-xs font-medium text-red-600">
          {errorMessage}
        </div>
      )}

      {successMessage && (
        <div className="mb-4 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-700">
          {successMessage}
        </div>
      )}

      <ListToolbar
        searchValue={searchTerm}
        onSearchChange={(value) => {
          setSearchTerm(value);
          setCurrentPage(1);
        }}
        searchPlaceholder="Search by journal no, reference or status..."
        records={data}
        filterLabels={["Status", "Reference"]}
        filterValues={listFilters}
        onFilterChange={(values) => {
          setListFilters(values);
          setCurrentPage(1);
        }}
      />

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
          data={filteredData}
          currentPage={currentPage}
          totalPages={Math.max(1, Math.ceil(totalItems / itemsPerPage))}
          onPageChange={setCurrentPage}
          totalItems={totalItems}
          itemsPerPage={itemsPerPage}
          onEdit={canEdit ? (record) => goToManage("edit", record) : undefined}
          canEditRow={isDraftRecord}
          onDelete={canDelete ? handleDelete : undefined}
          canDeleteRow={isDraftRecord}
          onView={(record) => goToManage("view", record)}
          onPrint={(record) => window.open(`/print/finance/journal-voucher/${record.id}`, '_blank')}
        />
      )}
    </div>
  );
}