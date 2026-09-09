"use client";

import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  Filter,
  Plus,
  Search,
  X,
} from "lucide-react";
import {
  DataTable,
  type Column,
} from "@/components/ui/DataTable";
import type { ShiftData } from "@/types/hr/shift";
import {
  deleteShift,
  fetchShifts,
} from "@/services/hr/shift-service";

export default function ShiftPage() {
  const router = useRouter();

  const [data, setData] = useState<ShiftData[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");

  const seq = useRef(0);
  const itemsPerPage = 10;

  const columns: Column<ShiftData>[] = [
    {
      header: "Shift",
      key: "name",
      render: (r) => (
        <div className="flex flex-col">
          <span className="font-semibold text-slate-900">
            {r.name || "—"}
          </span>
          <span className="font-mono text-xs text-slate-500">
            {r.code || "—"}
          </span>
        </div>
      ),
    },
    {
      header: "In Time",
      key: "inTime",
      className: "font-mono text-xs text-slate-500",
    },
    {
      header: "Out Time",
      key: "outTime",
      className: "font-mono text-xs text-slate-500",
    },
    {
      header: "Grace Minutes",
      key: "graceMinutes",
      className: "font-mono text-xs text-slate-500",
    },
  ];

  const load = useCallback(async () => {
    const id = ++seq.current;

    try {
      setLoading(true);
      setErrorMessage("");

      const r = await fetchShifts({
        page: currentPage,
        limit: itemsPerPage,
        search: searchTerm,
      });

      if (id !== seq.current) return;

      setData(r.data);
      setTotalItems(r.total);
    } catch (e) {
      if (id !== seq.current) return;

      setData([]);
      setTotalItems(0);
      setErrorMessage(
        e instanceof Error ? e.message : "Failed to fetch shifts."
      );
    } finally {
      if (id === seq.current) setLoading(false);
    }
  }, [currentPage, searchTerm]);

  useEffect(() => {
    const t = setTimeout(() => void load(), 400);

    return () => {
      clearTimeout(t);
      seq.current += 1;
    };
  }, [load]);

  const go = (
    mode: "create" | "edit" | "view",
    id?: string | number
  ) => {
    if (mode === "create") {
      router.push("/hr/shift/new");
      return;
    }

    if (id == null) return;

    router.push(
      `/hr/shift/${encodeURIComponent(String(id))}${
        mode === "view" ? "?mode=view" : ""
      }`
    );
  };

  const del = async (r: ShiftData) => {
    if (!confirm(`Delete shift "${r.name || r.code}"?`)) return;

    try {
      await deleteShift(r.id);

      if (data.length === 1 && currentPage > 1)
        setCurrentPage((p) => p - 1);
      else await load();
    } catch (e) {
      setErrorMessage(
        e instanceof Error ? e.message : "Failed to delete shift."
      );
    }
  };

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">
            Shift Management
          </h1>
          <p className="text-xs font-medium text-slate-500">
            Maintain HR attendance shift timing and grace minutes.
          </p>
        </div>

        <button
          onClick={() => go("create")}
          className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700 hover:cursor-pointer"
                                >
                                  <Plus size={16} strokeWidth={3} />
                                  Create new
        </button>
      </div>

      {errorMessage && (
        <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
          {errorMessage}
        </div>
      )}

      <SearchBar
        value={searchTerm}
        onChange={(v) => {
          setSearchTerm(v);
          setCurrentPage(1);
        }}
        placeholder="Search by code, name or time..."
      />

      <FilterBar />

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
          onDelete={del}
          onView={(r) => go("view", r.id)}
        />
      )}
    </div>
  );
}

function SearchBar({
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

function FilterBar() {
  return (
    <div className="mb-8 flex items-center gap-2">
      <button className="rounded-lg border border-slate-200 p-2 text-slate-500">
        <Filter size={18} />
      </button>

      <div className="flex items-center gap-2 rounded-full bg-accent-blue px-3 py-1.5 text-xs font-bold uppercase text-white">
        API Connected <X size={14} />
      </div>

      <button className="flex items-center gap-2 rounded-full border border-slate-200 px-4 py-1.5 text-xs text-slate-600">
        Status <ChevronDown size={14} />
      </button>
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