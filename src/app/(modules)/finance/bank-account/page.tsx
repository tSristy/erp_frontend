"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  Edit,
  Eye,
  Library,
  Plus,
  Trash2,
} from "lucide-react";

import ListToolbar from "@/components/ui/ListToolbar";
import {
  deleteBankAccount,
  fetchBankAccounts,
} from "@/services/finance/bank-account-service";
import type { BankAccountRecord } from "@/types/finance/bank-account";

export default function BankAccountListPage() {
  const [records, setRecords] = useState<BankAccountRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");
  const requestSequence = useRef(0);
  const itemsPerPage = 10;

  const loadRecords = useCallback(async () => {
    const requestId = ++requestSequence.current;
    setLoading(true);
    setErrorMessage("");

    try {
      const response = await fetchBankAccounts({
        page: currentPage,
        limit: itemsPerPage,
        search: searchQuery,
      });

      if (requestId !== requestSequence.current) return;
      setRecords(response.data);
      setTotalItems(response.total);
    } catch (error) {
      if (requestId !== requestSequence.current) return;
      console.error("Failed to fetch bank accounts", error);
      setRecords([]);
      setTotalItems(0);
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to fetch bank accounts.",
      );
    } finally {
      if (requestId === requestSequence.current) {
        setLoading(false);
      }
    }
  }, [currentPage, searchQuery]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadRecords();
    }, 350);

    return () => {
      clearTimeout(timer);
      requestSequence.current += 1;
    };
  }, [loadRecords]);

  const handleDelete = async (record: BankAccountRecord) => {
    if (!record.id || !confirm(`Delete bank account "${record.accountName}"?`)) {
      return;
    }

    try {
      setErrorMessage("");
      await deleteBankAccount(record.id);

      if (records.length === 1 && currentPage > 1) {
        setCurrentPage((page) => Math.max(1, page - 1));
      } else {
        await loadRecords();
      }
    } catch (error) {
      console.error("Failed to delete bank account", error);
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to delete bank account.",
      );
    }
  };

  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Bank Accounts
          </h1>
          <p className="mt-1 text-xs font-medium text-slate-500">
            Manage physical bank accounts and general-ledger mappings.
          </p>
        </div>

        <Link
          href="/finance/bank-account/new"
          className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700"
        >
          <Plus size={16} strokeWidth={3} />
          Create new
        </Link>
      </div>

      {errorMessage && (
        <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
          {errorMessage}
        </div>
      )}

      <div className="rounded-2xl border border-slate-100 bg-white shadow-sm shadow-slate-100/50">
        <ListToolbar
          searchValue={searchQuery}
          onSearchChange={(value) => {
            setSearchQuery(value);
            setCurrentPage(1);
          }}
          searchPlaceholder="Search by bank, account name, account number, branch, or GL account..."
          records={records}
        />

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/50">
                <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Bank
                </th>
                <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Branch
                </th>
                <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Account #
                </th>
                <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500">
                  GL Account
                </th>
                <th className="px-6 py-4 text-right text-xs font-bold uppercase tracking-wider text-slate-500">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-14 text-center text-slate-400">
                    Loading bank accounts...
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-14 text-center text-slate-400">
                    No bank accounts found.
                  </td>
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
                            {record.accountName || record.bankName || "—"}
                          </span>
                          <p className="mt-0.5 text-[11px] text-slate-500">
                            {record.bankName || "—"}
                          </p>
                        </div>
                        {!record.active && (
                          <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-600">
                            INACTIVE
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      {record.branchName || "—"}
                    </td>
                    <td className="px-6 py-4 font-mono text-slate-600">
                      {record.accountNumber || "—"}
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      {record.account ? (
                        <span className="font-medium">
                          {record.account.name}
                          {record.account.code ? (
                            <span className="text-slate-400">
                              {` (${record.account.code})`}
                            </span>
                          ) : null}
                        </span>
                      ) : (
                        <span className="italic text-slate-400">Unmapped</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          href={`/finance/bank-account/${record.id}?mode=view`}
                          title="View"
                          className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:border-blue-200 hover:text-accent-blue"
                        >
                          <Eye size={16} />
                        </Link>
                        <Link
                          href={`/finance/bank-account/${record.id}`}
                          title="Edit"
                          className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:border-blue-200 hover:text-accent-blue"
                        >
                          <Edit size={16} />
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDelete(record)}
                          title="Delete"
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
                : `${(currentPage - 1) * itemsPerPage + 1}-${Math.min(
                    currentPage * itemsPerPage,
                    totalItems,
                  )} OF ${totalItems}`}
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
                setCurrentPage((page) => Math.min(totalPages, page + 1))
              }
              disabled={currentPage >= totalPages}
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
