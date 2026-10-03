"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Search, Edit, Trash2, Library, ChevronLeft, ChevronRight } from "lucide-react";
import { fetchBankAccounts, deleteBankAccount } from "@/services/finance/bank-account-service";
import type { BankAccountRecord } from "@/types/finance/bank-account";
import ListToolbar from "@/components/ui/ListToolbar";
import { useRouter } from "next/navigation";

export default function BankAccountListPage() {
  const [records, setRecords] = useState<BankAccountRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const itemsPerPage = 10;

  useEffect(() => {
    loadRecords();
  }, [currentPage, searchQuery]);

  const loadRecords = async () => {
    setLoading(true);
    try {
      const response = await fetchBankAccounts({
        page: currentPage,
        limit: itemsPerPage,
        search: searchQuery,
      });
      setRecords(response.data);
      setTotalItems(response.total);
    } catch (error) {
      console.error("Failed to fetch bank accounts", error);
    } finally {
      setLoading(false);
    }
  };

  const goToManage = (mode: "create" | "edit" | "view", item?: any) => {
    if (mode === "create") {
      router.push(`/finance/bank-account/new`);
    } else if (item && item.id) {
      const modeQuery = mode === "view" ? "?mode=view" : "";
      router.push(`/finance/bank-account/${item.id}${modeQuery}`);
    }
  };

  const handleDelete = async (id: number) => {
    if (confirm("Are you sure you want to delete this bank account?")) {
      try {
        await deleteBankAccount(id);
        loadRecords();
      } catch (error) {
        console.error("Failed to delete bank account", error);
      }
    }
  };


  return (
    <div className="min-h-screen bg-slate-50/50 px-8 py-10 font-sans">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Bank Accounts
          </h1>
          <p className="text-sm font-medium text-slate-500 mt-1">
            Manage your physical bank accounts and GL mappings.
          </p>
        </div>

        <Link
          href="/finance/bank-account/new"
          className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700 hover:cursor-pointer"
                                >
                                  <Plus size={16} strokeWidth={3} />
                                  Create new
        </Link>
      </div>

      <div className="rounded-2xl border border-slate-100 bg-white shadow-sm shadow-slate-100/50">
              <ListToolbar
        searchValue={searchQuery}
        onSearchChange={(value) => {
          setSearchQuery(value);
          setCurrentPage(1);
        }}
        searchPlaceholder="Search banks or accounts..."
        records={records}
      />
        <div className="flex items-center gap-4 border-b border-slate-100 p-4">
          <div className="relative flex-1 sm:max-w-xs">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              placeholder="Search banks or accounts..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2 pl-10 pr-4 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:bg-white focus:ring-4 focus:ring-accent-blue/5"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/50">
                <th className="px-6 py-4 font-bold uppercase tracking-wider text-slate-500 text-xs">Bank</th>
                <th className="px-6 py-4 font-bold uppercase tracking-wider text-slate-500 text-xs">Branch</th>
                <th className="px-6 py-4 font-bold uppercase tracking-wider text-slate-500 text-xs">Account #</th>
                <th className="px-6 py-4 font-bold uppercase tracking-wider text-slate-500 text-xs">GL Account</th>
                <th className="px-6 py-4 font-bold uppercase tracking-wider text-slate-500 text-xs text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-400">Loading...</td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-400">No bank accounts found.</td>
                </tr>
              ) : (
                records.map((record) => (
                  <tr
                    key={record.id}
                    className="group transition-colors hover:bg-slate-50/50"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
                          <Library size={16} />
                        </div>
                        <div>
                          <span className="font-semibold text-slate-900">
                            {record.accountName || record.bankName}
                          </span>
                          {!record.active && (
                            <span className="ml-2 rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-600">
                              INACTIVE
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-slate-600">{record.branchName || "-"}</td>
                    <td className="px-6 py-4 text-slate-600">{record.accountNumber}</td>
                    <td className="px-6 py-4 text-slate-600">
                      {record.account ? (
                        <span className="font-medium">{record.account.name} <span className="text-slate-400">({record.account.code})</span></span>
                      ) : (
                        <span className="text-slate-400 italic">Unmapped</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2 opacity-0 transition-opacity group-hover:opacity-100">
                        <Link
                          href={`/finance/bank-account/${record.id}`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-white hover:text-accent-blue hover:shadow-sm hover:shadow-slate-200"
                        >
                          <Edit size={16} />
                        </Link>
                        <button
                          onClick={() => handleDelete(record.id!)}
                          className="erp-delete-icon-button"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs font-semibold text-slate-500">
          <span>ROWS PER PAGE: {itemsPerPage}</span>
          <div className="flex items-center gap-3">
            <span>
              {totalItems === 0
                ? "0-0 OF 0"
                : `${(currentPage - 1) * itemsPerPage + 1}-${Math.min(currentPage * itemsPerPage, totalItems)} OF ${totalItems}`}
            </span>
            <button
              type="button"
              onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
              disabled={currentPage <= 1}
              className="rounded-md p-1 text-slate-400 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-30"
            >
              <ChevronLeft size={16} />
            </button>
            <span className="flex h-7 min-w-7 items-center justify-center rounded-md bg-slate-900 px-2 text-white">
              {currentPage}
            </span>
            <button
              type="button"
              onClick={() =>
                setCurrentPage((page) =>
                  Math.min(Math.max(1, Math.ceil(totalItems / itemsPerPage)), page + 1),
                )
              }
              disabled={currentPage >= Math.max(1, Math.ceil(totalItems / itemsPerPage))}
              className="rounded-md p-1 text-slate-400 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-30"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
