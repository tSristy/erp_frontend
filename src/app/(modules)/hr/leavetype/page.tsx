"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Filter, Plus, Search, X } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import type { LeaveTypeData } from "@/types/hr/leave-type";
import {
  deleteLeaveType,
  fetchLeaveTypes,
} from "@/services/hr/leave-type-service";

export default function LeaveTypePage() {
  const router = useRouter();

  const [data, setData] = useState<LeaveTypeData[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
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
      `/hr/leavetype/${encodeURIComponent(String(id))}${
        mode === "view" ? "?mode=view" : ""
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

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <Header
        title="Leave Type Management"
        sub="Maintain leave categories and yearly day allocation."
        button="Create new"
        onAdd={() => go("create")}
      />

      {errorMessage && <ErrorBox message={errorMessage} />}

      <SearchBox
        value={searchTerm}
        onChange={(v) => {
          setSearchTerm(v);
          setCurrentPage(1);
        }}
        placeholder="Search by name, description or type..."
      />

      <FilterBar labels={["Type", "Status"]} />

      {loading ? (
        <Loading />
      ) : (
        <DataTable
          columns={columns}
          data={data}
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

function ErrorBox({ message }: { message: string }) {
  return (
    <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
      {message}
    </div>
  );
}

function SearchBox({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
}) {
  return (
    <div className="relative mb-6">
      <Search
        className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
        size={18}
      />

      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full max-w-lg rounded-xl border border-slate-200 bg-white py-2.5 pl-12 pr-4 text-sm shadow-sm outline-none focus:border-accent-blue"
      />
    </div>
  );
}

function FilterBar({ labels }: { labels: string[] }) {
  return (
    <div className="mb-8 flex items-center gap-2">
      <button className="rounded-lg border border-slate-200 p-2 text-slate-500">
        <Filter size={18} />
      </button>

      <div className="flex items-center gap-2 rounded-full bg-accent-blue px-3 py-1.5 text-xs font-bold uppercase text-white">
        API Connected <X size={14} />
      </div>

      {labels.map((label) => (
        <button
          key={label}
          className="flex items-center gap-2 rounded-full border border-slate-200 px-4 py-1.5 text-xs text-slate-600"
        >
          {label}
          <ChevronDown size={14} />
        </button>
      ))}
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