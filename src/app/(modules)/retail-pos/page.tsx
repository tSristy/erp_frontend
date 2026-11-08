"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  DollarSign,
  RotateCcw,
  ShoppingCart,
  TrendingUp,
} from "lucide-react";
import { useRouter } from "next/navigation";
import type { RetailTransactionRecord } from "@/types/retail-pos/retail-transaction";
import { fetchRetailTransactions } from "@/services/retail-pos/retail-transaction-service";

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export default function RetailPosDashboard() {
  const router = useRouter();
  const [transactions, setTransactions] = useState<RetailTransactionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadDashboard() {
      try {
        setLoading(true);
        setErrorMessage("");
        const result = await fetchRetailTransactions({ page: 1, limit: 50 });
        if (!cancelled) setTransactions(result.data);
      } catch (error) {
        console.error(error);
        if (!cancelled) {
          setTransactions([]);
          setErrorMessage(
            error instanceof Error ? error.message : "Failed to load Retail POS dashboard.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadDashboard();
    return () => {
      cancelled = true;
    };
  }, []);

  const today = new Date().toISOString().slice(0, 10);
  const todayTransactions = useMemo(
    () => transactions.filter((transaction) => transaction.transactionDate.slice(0, 10) === today),
    [today, transactions],
  );
  const sales = todayTransactions.filter((transaction) => transaction.transactionType === "SALES");
  const returns = todayTransactions.filter((transaction) => transaction.transactionType === "RETURN");
  const totalSales = sales.reduce(
    (sum, transaction) => sum + transaction.totalAmount,
    0,
  );
  const averageTicket = sales.length ? totalSales / sales.length : 0;
  const recent = [...transactions]
    .sort((left, right) => right.id - left.id)
    .slice(0, 5);

  return (
    <div className="min-h-screen bg-slate-50 p-10 font-sans">
      <div className="mb-10">
        <h1 className="text-3xl font-black tracking-tight text-slate-900">Retail Dashboard</h1>
        <p className="mt-1 text-sm font-medium text-slate-500">
          Backend retail transaction summary for today.
        </p>
      </div>

      {errorMessage && (
        <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
          {errorMessage}
        </div>
      )}


      {loading ? (
        <div className="py-5">
          <div className="h-1 w-full overflow-hidden bg-slate-200">
            <div className="h-full animate-linear-loading bg-blue-200" />
          </div>
        </div>
      ) : (
        <>
          <div className="mb-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
            <MetricCard
              label="Today's Sales"
              value={formatCurrency(totalSales)}
              note="Completed backend SALES transactions"
              icon={<DollarSign size={20} />}
              iconClass="bg-emerald-100 text-emerald-600"
            />
            <MetricCard
              label="Sales Count"
              value={String(sales.length)}
              note="Today's retail sales"
              icon={<ShoppingCart size={20} />}
              iconClass="bg-blue-100 text-blue-600"
            />
            <MetricCard
              label="Average Ticket"
              value={formatCurrency(averageTicket)}
              note="Average per sale today"
              icon={<TrendingUp size={20} />}
              iconClass="bg-purple-100 text-purple-600"
            />
            <MetricCard
              label="Returns"
              value={String(returns.length)}
              note="Today's backend RETURN transactions"
              icon={<RotateCcw size={20} />}
              iconClass="bg-rose-100 text-rose-600"
            />
          </div>

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
            <div className="rounded-3xl border border-slate-100 bg-white p-8 shadow-sm lg:col-span-2">
              <div className="mb-6 flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900">Recent Transactions</h2>
                <button
                  onClick={() => router.push("/retail-pos/possales")}
                  className="flex items-center gap-1 text-sm font-bold text-blue-600 hover:text-blue-700"
                >
                  View Sales <ArrowRight size={16} />
                </button>
              </div>

              <div className="space-y-4">
                {recent.length === 0 ? (
                  <p className="text-sm text-slate-500">No backend transactions found.</p>
                ) : (
                  recent.map((transaction) => (
                    <div
                      key={transaction.id}
                      className="flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50 p-4"
                    >
                      <div className="flex items-center gap-4">
                        <div
                          className={`flex h-10 w-10 items-center justify-center rounded-full text-sm font-bold ${
                            transaction.transactionType === "SALES"
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-rose-100 text-rose-700"
                          }`}
                        >
                          {transaction.transactionType === "SALES" ? "S" : "R"}
                        </div>
                        <div>
                          <h3 className="font-bold text-slate-900">
                            {transaction.transactionNo || `Transaction ${transaction.id}`}
                          </h3>
                          <p className="text-xs font-semibold text-slate-500">
                            {transaction.customerName} · {transaction.warehouseName}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <span
                          className={`font-black ${
                            transaction.transactionType === "SALES"
                              ? "text-slate-900"
                              : "text-rose-600"
                          }`}
                        >
                          {transaction.transactionType === "SALES" ? "+" : "-"}
                          {formatCurrency(transaction.totalAmount)}
                        </span>
                        <span className="block text-xs font-semibold text-slate-400">
                          {transaction.status}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="rounded-3xl bg-slate-900 p-8 text-white shadow-xl">
              <h2 className="mb-6 text-lg font-bold text-white">Quick Actions</h2>
              <div className="space-y-4">
                <button
                  onClick={() => router.push("/retail-pos/possales/new")}
                  className="flex w-full items-center justify-between rounded-2xl bg-white/10 p-4 font-bold transition-colors hover:bg-white/20"
                >
                  <span>New POS Sale</span>
                  <ShoppingCart size={18} />
                </button>
                <button
                  onClick={() => router.push("/retail-pos/posreturn/new")}
                  className="flex w-full items-center justify-between rounded-2xl bg-white/10 p-4 font-bold text-rose-200 transition-colors hover:bg-white/20"
                >
                  <span>Process Return</span>
                  <ArrowRight size={18} />
                </button>
                <button
                  onClick={() => router.push("/retail-pos/reports")}
                  className="flex w-full items-center justify-between rounded-2xl bg-white/10 p-4 font-bold transition-colors hover:bg-white/20"
                >
                  <span>POS Reports</span>
                  <ArrowRight size={18} />
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function MetricCard({
  label,
  value,
  note,
  icon,
  iconClass,
}: {
  label: string;
  value: string;
  note: string;
  icon: React.ReactNode;
  iconClass: string;
}) {
  return (
    <div className="flex flex-col justify-between rounded-3xl border border-slate-100 bg-white p-6 shadow-sm">
      <div className="mb-4 flex items-center justify-between">
        <span className="text-sm font-bold uppercase tracking-wider text-slate-500">{label}</span>
        <div className={`rounded-xl p-2 ${iconClass}`}>{icon}</div>
      </div>
      <div>
        <span className="text-3xl font-black text-slate-900">{value}</span>
        <div className="mt-2 text-sm font-bold text-slate-400">{note}</div>
      </div>
    </div>
  );
}
