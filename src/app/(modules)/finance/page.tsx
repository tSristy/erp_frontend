"use client";

import React, { useEffect, useState } from "react";
import { Briefcase, Factory, Store, FileText, ArrowUpRight, ArrowDownRight, TrendingUp, Activity } from "lucide-react";
import { fetchFinanceMetrics, FinanceMetrics } from "@/services/finance/dashboard-service";

export default function FinancePage() {
  const [metrics, setMetrics] = useState<FinanceMetrics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const data = await fetchFinanceMetrics();
        setMetrics(data);
      } catch (error) {
        console.error("Failed to fetch finance metrics", error);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  if (loading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <p className="text-sm text-slate-500 font-medium">Loading Dashboard...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50/50 px-8 py-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Finance Dashboard
          </h1>
          <p className="text-sm font-medium text-slate-500 mt-1">
            Overview of your financial performance and active records.
          </p>
        </div>
        
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-600">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500"></span>
            </span>
            Live Data
          </span>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
        {/* Metric 1 */}
        <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50 transition-all hover:shadow-md">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Active Accounts
            </h3>
            <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
              <Briefcase size={18} />
            </div>
          </div>
          <div className="flex items-end gap-3">
            <p className="text-3xl font-black text-slate-900">{metrics?.totalAccounts || 0}</p>
          </div>
          <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-slate-50">
            <div className="h-full bg-accent-blue" style={{ width: '70%' }}></div>
          </div>
        </div>

        {/* Metric 2 */}
        <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50 transition-all hover:shadow-md">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Journal Entries
            </h3>
            <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
              <FileText size={18} />
            </div>
          </div>
          <div className="flex items-end gap-3">
            <p className="text-3xl font-black text-slate-900">{metrics?.totalJournalEntries || 0}</p>
          </div>
          <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-slate-50">
            <div className="h-full bg-emerald-500" style={{ width: '45%' }}></div>
          </div>
        </div>

        {/* Metric 3 */}
        <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50 transition-all hover:shadow-md">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Cost Centers
            </h3>
            <div className="rounded-lg bg-orange-50 p-2 text-orange-500">
              <Store size={18} />
            </div>
          </div>
          <div className="flex items-end gap-3">
            <p className="text-3xl font-black text-slate-900">{metrics?.totalCostCenters || 0}</p>
          </div>
          <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-slate-50">
            <div className="h-full bg-orange-400" style={{ width: '80%' }}></div>
          </div>
        </div>

        {/* Metric 4 */}
        <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50 transition-all hover:shadow-md">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Profit Centers
            </h3>
            <div className="rounded-lg bg-purple-50 p-2 text-purple-600">
              <Factory size={18} />
            </div>
          </div>
          <div className="flex items-end gap-3">
            <p className="text-3xl font-black text-slate-900">{metrics?.totalProfitCenters || 0}</p>
          </div>
          <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-slate-50">
            <div className="h-full bg-purple-500" style={{ width: '35%' }}></div>
          </div>
        </div>
      </div>
      
      {/* Additional UI structure to make dashboard look rich */}
      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
          <div className="mb-6 flex items-center justify-between border-b border-slate-50 pb-4">
             <div className="flex items-center gap-3">
                <div className="rounded-lg bg-slate-50 p-2 text-slate-600">
                  <TrendingUp size={18} />
                </div>
                <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                  Recent Activities
                </h3>
             </div>
             <button className="text-xs font-bold text-accent-blue hover:underline">View All</button>
          </div>
          
          <div className="flex flex-col items-center justify-center py-10 text-center">
             <Activity size={32} className="mb-3 text-slate-300" />
             <p className="text-sm font-medium text-slate-500">Activity stream will appear here</p>
             <p className="text-xs text-slate-400">As transactions occur, they will be logged to this feed.</p>
          </div>
        </div>
        
        <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
          <div className="mb-6 flex items-center gap-3 border-b border-slate-50 pb-4">
              <div className="rounded-lg bg-slate-50 p-2 text-slate-600">
                <Briefcase size={18} />
              </div>
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                Quick Actions
              </h3>
          </div>
          
          <div className="space-y-3">
             <a href="/finance/account" className="flex items-center justify-between rounded-xl border border-slate-100 p-4 transition-all hover:border-accent-blue hover:bg-blue-50/30 group">
                <div>
                   <p className="text-sm font-bold text-slate-800 group-hover:text-accent-blue">Manage Accounts</p>
                   <p className="text-xs text-slate-500 mt-0.5">Add or update chart of accounts</p>
                </div>
                <ArrowUpRight size={16} className="text-slate-400 group-hover:text-accent-blue" />
             </a>
             <a href="/finance/cost-center" className="flex items-center justify-between rounded-xl border border-slate-100 p-4 transition-all hover:border-accent-blue hover:bg-blue-50/30 group">
                <div>
                   <p className="text-sm font-bold text-slate-800 group-hover:text-accent-blue">Cost Centers</p>
                   <p className="text-xs text-slate-500 mt-0.5">Track departmental expenses</p>
                </div>
                <ArrowUpRight size={16} className="text-slate-400 group-hover:text-accent-blue" />
             </a>
             <a href="/finance/profit-center" className="flex items-center justify-between rounded-xl border border-slate-100 p-4 transition-all hover:border-accent-blue hover:bg-blue-50/30 group">
                <div>
                   <p className="text-sm font-bold text-slate-800 group-hover:text-accent-blue">Profit Centers</p>
                   <p className="text-xs text-slate-500 mt-0.5">Monitor revenue generation</p>
                </div>
                <ArrowUpRight size={16} className="text-slate-400 group-hover:text-accent-blue" />
             </a>
             <a href="/finance/project" className="flex items-center justify-between rounded-xl border border-slate-100 p-4 transition-all hover:border-accent-blue hover:bg-blue-50/30 group">
                <div>
                   <p className="text-sm font-bold text-slate-800 group-hover:text-accent-blue">Projects</p>
                   <p className="text-xs text-slate-500 mt-0.5">Manage project lifecycle</p>
                </div>
                <ArrowUpRight size={16} className="text-slate-400 group-hover:text-accent-blue" />
             </a>
             <a href="/finance/loan" className="flex items-center justify-between rounded-xl border border-slate-100 p-4 transition-all hover:border-accent-blue hover:bg-blue-50/30 group">
                <div>
                   <p className="text-sm font-bold text-slate-800 group-hover:text-accent-blue">Loans</p>
                   <p className="text-xs text-slate-500 mt-0.5">Manage finance loans</p>
                </div>
                <ArrowUpRight size={16} className="text-slate-400 group-hover:text-accent-blue" />
             </a>
             <a href="/finance/internal-order" className="flex items-center justify-between rounded-xl border border-slate-100 p-4 transition-all hover:border-accent-blue hover:bg-blue-50/30 group">
                <div>
                   <p className="text-sm font-bold text-slate-800 group-hover:text-accent-blue">Internal Orders</p>
                   <p className="text-xs text-slate-500 mt-0.5">Temporary cost collectors</p>
                </div>
                <ArrowUpRight size={16} className="text-slate-400 group-hover:text-accent-blue" />
             </a>
          </div>
        </div>
      </div>
    </div>
  );
}
