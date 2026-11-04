"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, RefreshCw, Search } from "lucide-react";
import { DataTable, type Column } from "@/components/ui/DataTable";
import ListToolbar, {
  applyListFilters,
  type ListFilterValues,
} from "@/components/ui/ListToolbar";
import { WarrantyLoading } from "./WarrantyFormLayout";

type WarrantyListPageProps<T extends { id: number | string }> = {
  title: string;
  description: string;
  basePath: string;
  columns: Column<T>[];
  fetchRecords: () => Promise<T[]>;
  deleteRecord?: (id: string | number) => Promise<void>;
  deleteMessage?: (record: T) => string;
  allowEdit?: boolean;
  createLabel?: string;
  searchPlaceholder?: string;
  filterLabels?: string[];
  secondaryAction?: React.ReactNode;
  emptyMessage?: string;
};

export default function WarrantyListPage<T extends { id: number | string }>({
  title,
  description,
  basePath,
  columns,
  fetchRecords,
  deleteRecord,
  deleteMessage,
  allowEdit = true,
  createLabel = "Create new",
  searchPlaceholder = "Search records...",
  filterLabels = [],
  secondaryAction,
  emptyMessage = "No records found.",
}: WarrantyListPageProps<T>) {
  const router = useRouter();
  const [records, setRecords] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [filters, setFilters] = useState<ListFilterValues>({});
  const [currentPage, setCurrentPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [deletingId, setDeletingId] = useState<string | number | null>(null);
  const deleteLock = useRef(false);
  const itemsPerPage = 10;

  useEffect(() => {
    let cancelled = false;
    fetchRecords()
      .then((data) => {
        if (!cancelled) setRecords(data);
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Unable to load records. Please try again.",
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [fetchRecords, reloadKey]);

  const reloadRecords = () => {
    setLoading(true);
    setErrorMessage("");
    setReloadKey((value) => value + 1);
  };

  const filteredRecords = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    const matches = query
      ? records.filter((record) =>
          Object.values(record).some(
            (value) =>
              (typeof value === "string" || typeof value === "number") &&
              String(value).toLowerCase().includes(query),
          ),
        )
      : records;
    return applyListFilters(matches, filters);
  }, [records, searchTerm, filters]);

  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / itemsPerPage));
  const page = Math.min(currentPage, totalPages);
  const pageRecords = filteredRecords.slice(
    (page - 1) * itemsPerPage,
    page * itemsPerPage,
  );

  const handleDelete = async (record: T) => {
    if (!deleteRecord || deleteLock.current) return;
    if (!window.confirm(deleteMessage?.(record) || "Delete this record?")) return;
    deleteLock.current = true;
    setDeletingId(record.id);
    setErrorMessage("");
    try {
      await deleteRecord(record.id);
      reloadRecords();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to delete this record.",
      );
    } finally {
      deleteLock.current = false;
      setDeletingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-white p-6 font-sans lg:p-10">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            {title}
          </h1>
          <p className="mt-1 text-xs font-medium text-slate-500">{description}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={loading || deletingId !== null}
            onClick={reloadRecords}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-bold uppercase text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
          {secondaryAction}
          <Link
            href={`${basePath}/new`}
            className="inline-flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700"
          >
            <Plus size={16} strokeWidth={3} />
            {createLabel}
          </Link>
        </div>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600"
        >
          {errorMessage}
        </div>
      )}

      {deletingId !== null && (
        <p role="status" className="mb-4 text-sm text-slate-500">
          Deleting record...
        </p>
      )}

      <ListToolbar
        searchValue={searchTerm}
        onSearchChange={(value) => {
          setSearchTerm(value);
          setCurrentPage(1);
        }}
        searchPlaceholder={searchPlaceholder}
        records={records}
        filterLabels={filterLabels}
        filterValues={filters}
        onFilterChange={(value) => {
          setFilters(value);
          setCurrentPage(1);
        }}
      />

      {loading ? (
        <WarrantyLoading label="Loading records..." />
      ) : filteredRecords.length === 0 ? (
        <div className="rounded-2xl border border-slate-100 bg-white px-6 py-20 text-center shadow-sm">
          <Search size={30} className="mx-auto mb-4 text-slate-300" />
          <p className="text-sm text-slate-500">
            {searchTerm || Object.values(filters).some(Boolean)
              ? "No records match your search or filters."
              : emptyMessage}
          </p>
        </div>
      ) : (
        <DataTable
          columns={columns}
          data={pageRecords}
          currentPage={page}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
          totalItems={filteredRecords.length}
          itemsPerPage={itemsPerPage}
          onEdit={
            allowEdit
              ? (record) =>
                  router.push(`${basePath}/${encodeURIComponent(String(record.id))}`)
              : undefined
          }
          onView={(record) =>
            router.push(
              `${basePath}/${encodeURIComponent(String(record.id))}?mode=view`,
            )
          }
          onDelete={deleteRecord ? handleDelete : undefined}
          canDeleteRow={() => deletingId === null}
        />
      )}
    </div>
  );
}
