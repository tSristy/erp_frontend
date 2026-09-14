"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { fetchLoans, deleteLoan } from "@/services/finance/loan-service";
import type { LoanData } from "@/types/finance/loan";

export default function LoanPage() {
  const router = useRouter();
  const [data, setData] = useState<LoanData[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const itemsPerPage = 10;

  const columns: Column<LoanData>[] = [
    {
      header: "Code",
      key: "code",
      render: (item) => (
        <span className="font-mono text-[13px] font-semibold text-slate-700">
          {item.code}
        </span>
      ),
    },
    {
      header: "Name",
      key: "name",
      render: (item) => (
        <span className="font-semibold leading-tight text-slate-900">
          {item.name}
        </span>
      ),
    },
    {
      header: "Principal",
      key: "principalAmount",
      render: (item) => (
        <span className="text-slate-500">
          ${Number(item.principalAmount).toFixed(2)}
        </span>
      ),
    },
    {
      header: "Interest Rate",
      key: "interestRate",
      render: (item) => (
        <span className="text-slate-500">
          {Number(item.interestRate).toFixed(2)}%
        </span>
      ),
    },
    {
      header: "Status",
      key: "active",
      render: (item) => (
        <Badge variant={item.active ? "success" : "neutral"}>
          {item.active ? "Active" : "Inactive"}
        </Badge>
      ),
    },
  ];

  useEffect(() => {
    let cancelled = false;

    async function loadRecords() {
      try {
        setLoading(true);
        const result = await fetchLoans({
          page: currentPage,
          limit: itemsPerPage,
          search: searchTerm,
        });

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
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadRecords();

    return () => {
      cancelled = true;
    };
  }, [currentPage, searchTerm]);


  const handleDelete = async (item: any) => {
    if (confirm("Are you sure you want to delete this loan?")) {
      try {
        await deleteLoan(item.id);
        // Reload data
        setCurrentPage(1);
        const result = await fetchLoans({ page: 1, limit: itemsPerPage, search: searchTerm });
        setData(result.data);
        setTotalItems(result.total);
      } catch (error) {
        console.error("Failed to delete loan:", error);
        alert("Could not delete loan. It may be in use.");
      }
    }
  };

  const goToManage = (mode: "create" | "edit" | "view", item?: any) => {
    if (mode === "create") {
      router.push(`/finance/loan/new`);
    } else if (item && item.id) {
      const modeQuery = mode === "view" ? "?mode=view" : "";
      router.push(`/finance/loan/${item.id}${modeQuery}`);
    }
  };

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Loan Management
          </h1>
          <p className="text-xs font-medium text-slate-500">
            Finance loans
          </p>
        </div>

        <button
          onClick={() => goToManage("create")}
className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700 hover:cursor-pointer"
                      >
                        <Plus size={16} strokeWidth={3} />
                        Create new
        </button>
      </div>

      <div className="relative mb-6">
        <Search
          className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
          size={18}
        />
        <input
          type="text"
          value={searchTerm}
          onChange={(event) => {
            setSearchTerm(event.target.value);
            setCurrentPage(1);
          }}
          placeholder="Search loans..."
          className="w-full max-w-lg rounded-xl border border-slate-200 bg-white py-2.5 pl-12 pr-4 text-sm shadow-sm outline-none transition-all focus:border-accent-blue"
        />
      </div>

      {loading ? (
        <div className="py-5">
          <div className="z-50 h-1 w-full overflow-hidden bg-gray-200">
            <div className="h-full animate-linear-loading bg-blue-100" />
          </div>
          <div className="py-20 text-center text-sm text-slate-400 animate-pulse">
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
          onEdit={(item) => goToManage("edit", item)}
          onView={(item) => goToManage("view", item)}
          onDelete={handleDelete}
        />
      )}
    </div>
  );
}
