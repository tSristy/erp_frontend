"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import ListToolbar, { applyListFilters, type ListFilterValues } from "@/components/ui/ListToolbar";
import type { LeaveTypeData } from "@/types/hr/leave-type";
import { deleteLeaveType, fetchLeaveTypes } from "@/services/hr/leave-type-service";

export default function LeaveTypePage() {
  const router = useRouter();

  const [data, setData] = useState<LeaveTypeData[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [listFilters, setListFilters] = useState<ListFilterValues>({});
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");

  const seq = useRef(0);
  const itemsPerPage = 10;

  const columns: Column<LeaveTypeData>[] = [
    {
      header: "Leave Type",
      key: "name",
      render: (r) => (
        <div className="flex flex-col">
          <span className="font-semibold leading-tight text-slate-900">
            {r.name || "—"}
          </span>
          <span className="text-[11px] text-slate-500">
            {r.description || "No description"}
          </span>
        </div>
      ),
    },
    {
      header: "Type",
      key: "type",
      render: (r) => <Badge variant="blue">{r.type || "—"}</Badge>,
    },
    {
      header: "Days",
      key: "days",
      className: "font-mono text-xs text-slate-500",
    },
  ];

  const loadRecords = useCallback(async () => {
    const id = ++seq.current;

    try {
      setLoading(true);
      setErrorMessage("");

      const result = await fetchLeaveTypes({
        page: currentPage,
        limit: itemsPerPage,
        search: searchTerm,
      });

      if (id !== seq.current) return;

      setData(result.data);
      setTotalItems(result.total);
    } catch (error) {
      if (id !== seq.current) return;

      setData([]);
      setTotalItems(0);
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Failed to fetch leave types."
      );
    } finally {
      if (id === seq.current) setLoading(false);
    }
  }, [currentPage, searchTerm]);

  useEffect(() => {
    const timer = setTimeout(() => void loadRecords(), 400);

    return () => {
      clearTimeout(timer);
      seq.current += 1;
    };
  }, [loadRecords]);

  const go = (
    mode: "create" | "edit" | "view",
    id?: string | number
  ) => {
    if (mode === "create") {
      router.push("/hr/leavetype/new");
      return;
    }

    if (id == null) return;

    router.push(
      `/hr/leavetype/${encodeURIComponent(String(id))}${mode === "view" ? "?mode=view" : ""
      }`
    );
  };

  const handleDelete = async (record: LeaveTypeData) => {
    if (!confirm(`Delete leave type "${record.name || record.id}"?`))
      return;

    try {
      setErrorMessage("");
      await deleteLeaveType(record.id);

      if (data.length === 1 && currentPage > 1)
        setCurrentPage((p) => Math.max(1, p - 1));
      else await loadRecords();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Failed to delete leave type."
      );
    }
  };

  const filteredData = applyListFilters(data, listFilters);

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <Header
        title="Leave Type Management"
        sub="Maintain leave categories and yearly day allocation."
        button="Create new"
        onAdd={() => go("create")}
      />

      {errorMessage && <ErrorBox message={errorMessage} />}

      <ListToolbar
        searchValue={searchTerm}
        onSearchChange={(value) => {
          setSearchTerm(value);
          setCurrentPage(1);
        }}
        searchPlaceholder="Search by name, description or type..."
        records={data}
        filterLabels={[]}
        filterValues={listFilters}
        onFilterChange={(values) => {
          setListFilters(values);
          setCurrentPage(1);
        }}
      />

      {loading ? (
        <Loading />
      ) : (
        <DataTable
          columns={columns}
          data={filteredData}
          currentPage={currentPage}
          totalPages={Math.max(
            1,
            Math.ceil(totalItems / itemsPerPage)
          )}
          onPageChange={setCurrentPage}
          totalItems={totalItems}
          itemsPerPage={itemsPerPage}
          onEdit={(r) => go("edit", r.id)}
          onDelete={handleDelete}
          onView={(r) => go("view", r.id)}
        />
      )}
    </div>
  );
}

function Header({
  title,
  sub,
  button,
  onAdd,
}: {
  title: string;
  sub: string;
  button: string;
  onAdd: () => void;
}) {
  return (
    <div className="mb-10 flex items-center justify-between">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900">
          {title}
        </h1>

        <p className="text-xs font-medium text-slate-500">
          {sub}
        </p>
      </div>

      <button
        type="button"
        onClick={onAdd}
        className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700 hover:cursor-pointer"
      >
        <Plus size={16} strokeWidth={3} />

        {button}
      </button>
    </div>
  );
}

function ErrorBox({ message }: { message: string; }) {
  return (
    <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
      {message}
    </div>
  );
}

function Loading() {
  return (
    <div className="py-20 text-center text-sm text-slate-400">
      Synchronizing with server...
    </div>
  );
}