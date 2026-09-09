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
import { Badge } from "@/components/ui/Badge";
import {
  DataTable,
  type Column,
} from "@/components/ui/DataTable";
import type { WeekendData } from "@/types/hr/weekend";
import {
  deleteWeekend,
  fetchWeekends,
} from "@/services/hr/weekend-service";

export default function WeekendPage() {
  const router = useRouter();

  const [data, setData] = useState<WeekendData[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");

  const seq = useRef(0);
  const itemsPerPage = 10;

  const columns: Column<WeekendData>[] = [
    {
      header: "Weekend",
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
      header: "Weekend 1",
      key: "weekend1",
      render: (r) => (
        <Badge variant="neutral">
          {r.weekend1 || "Not Set"}
        </Badge>
      ),
    },
    {
      header: "Weekend 2",
      key: "weekend2",
      render: (r) => (
        <Badge variant="neutral">
          {r.weekend2 || "Not Set"}
        </Badge>
      ),
    },
  ];

  const load = useCallback(async () => {
    const id = ++seq.current;

    try {
      setLoading(true);
      setErrorMessage("");

      const result = await fetchWeekends({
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
          : "Failed to fetch weekends."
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
      router.push("/hr/weekend/new");
      return;
    }

    if (id == null) return;

    router.push(
      `/hr/weekend/${encodeURIComponent(String(id))}${
        mode === "view" ? "?mode=view" : ""
      }`
    );
  };

  const del = async (r: WeekendData) => {
    if (!confirm(`Delete weekend "${r.name || r.id}"?`)) return;

    try {
      await deleteWeekend(r.id);

      if (data.length === 1 && currentPage > 1)
        setCurrentPage((p) => p - 1);
      else await load();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Failed to delete weekend."
      );
    }
  };

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">
            Weekend Management
          </h1>
          <p className="text-xs text-slate-500">
            Maintain weekly off day setup.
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

      <div className="relative mb-6">
        <Search
          className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
          size={18}
        />

        <input
          value={searchTerm}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            setCurrentPage(1);
          }}
          placeholder="Search by code, name or weekend day..."
          className="w-full max-w-lg rounded-xl border border-slate-200 bg-white py-2.5 pl-12 pr-4 text-sm shadow-sm outline-none focus:border-accent-blue"
        />
      </div>

      <div className="mb-8 flex items-center gap-2">
        <button className="rounded-lg border border-slate-200 p-2 text-slate-500">
          <Filter size={18} />
        </button>

        <div className="flex items-center gap-2 rounded-full bg-accent-blue px-3 py-1.5 text-xs font-bold uppercase text-white">
          API Connected
          <X size={14} />
        </div>

        <button className="flex items-center gap-2 rounded-full border border-slate-200 px-4 py-1.5 text-xs text-slate-600">
          Weekend Day
          <ChevronDown size={14} />
        </button>
      </div>

      {loading ? (
        <div className="py-20 text-center text-sm text-slate-400">
          Synchronizing with server...
        </div>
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