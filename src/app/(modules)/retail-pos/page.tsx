"use client";

import React, { useEffect, useState } from "react";
import { ShoppingCart, TrendingUp, DollarSign, Users, ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { getMockTransactions } from "@/services/retail-pos/retail-service";

export default function RetailPosDashboard() {
  const router = useRouter();
  const [stats, setStats] = useState({ totalSales: 0, orderCount: 0, avgTicket: 0, returnCount: 0 });
  const [recent, setRecent] = useState<any[]>([]);

  useEffect(() => {
    const transactions = getMockTransactions();
    const sales = transactions.filter(t => t.type === "SALES");
    const returns = transactions.filter(t => t.type === "RETURN");
    
    const total = sales.reduce((sum, t) => sum + t.totalAmount, 0);
    const orderCount = sales.length;
    
    setStats({
      totalSales: total,
      orderCount,
      avgTicket: orderCount ? Math.round(total / orderCount) : 0,
      returnCount: returns.length
    });

    setRecent(transactions.slice(-5).reverse());
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 p-10 font-sans">
      <div className="mb-10">
        <h1 className="text-3xl font-black tracking-tight text-slate-900">Retail Dashboard</h1>
        <p className="text-sm font-medium text-slate-500 mt-1">Overview of today's retail performance.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
        {/* Metric Cards */}
        <div className="rounded-3xl bg-white p-6 shadow-sm border border-slate-100 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-bold text-slate-500 uppercase tracking-wider">Total Sales</span>
            <div className="p-2 bg-emerald-100 text-emerald-600 rounded-xl"><DollarSign size={20} /></div>
          </div>
          <div>
            <span className="text-4xl font-black text-slate-900">৳{stats.totalSales}</span>
            <div className="flex items-center gap-1 mt-2 text-sm font-bold text-emerald-500">
              <TrendingUp size={16} /> <span>+12% vs yesterday</span>
            </div>
          </div>
        </div>

        <div className="rounded-3xl bg-white p-6 shadow-sm border border-slate-100 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-bold text-slate-500 uppercase tracking-wider">Total Orders</span>
            <div className="p-2 bg-blue-100 text-blue-600 rounded-xl"><ShoppingCart size={20} /></div>
          </div>
          <div>
            <span className="text-4xl font-black text-slate-900">{stats.orderCount}</span>
            <div className="flex items-center gap-1 mt-2 text-sm font-bold text-slate-400">
              <span>Completed transactions</span>
            </div>
          </div>
        </div>

        <div className="rounded-3xl bg-white p-6 shadow-sm border border-slate-100 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-bold text-slate-500 uppercase tracking-wider">Avg Ticket Size</span>
            <div className="p-2 bg-purple-100 text-purple-600 rounded-xl"><TrendingUp size={20} /></div>
          </div>
          <div>
            <span className="text-4xl font-black text-slate-900">৳{stats.avgTicket}</span>
            <div className="flex items-center gap-1 mt-2 text-sm font-bold text-slate-400">
              <span>Per transaction average</span>
            </div>
          </div>
        </div>

        <div className="rounded-3xl bg-white p-6 shadow-sm border border-slate-100 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-bold text-slate-500 uppercase tracking-wider">Total Returns</span>
            <div className="p-2 bg-rose-100 text-rose-600 rounded-xl"><Users size={20} /></div>
          </div>
          <div>
            <span className="text-4xl font-black text-slate-900">{stats.returnCount}</span>
            <div className="flex items-center gap-1 mt-2 text-sm font-bold text-rose-500">
              <span>Processed refunds</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 rounded-3xl bg-white p-8 shadow-sm border border-slate-100">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-bold text-slate-900">Recent Transactions</h2>
            <button onClick={() => router.push("/retail-pos/possales")} className="text-sm font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1">
              View All <ArrowRight size={16} />
            </button>
          </div>
          <div className="space-y-4">
            {recent.length === 0 ? <p className="text-slate-500 text-sm">No recent transactions.</p> : recent.map((t, idx) => (
              <div key={idx} className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 border border-slate-100">
                <div className="flex items-center gap-4">
                  <div className={`h-10 w-10 rounded-full flex items-center justify-center font-bold text-sm ${t.type === 'SALES' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                    {t.type === 'SALES' ? 'S' : 'R'}
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900">{t.transactionNo}</h3>
                    <p className="text-xs font-semibold text-slate-500">{t.type === 'SALES' ? 'Sales Invoice' : 'Return Note'}</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className={`font-black ${t.type === 'SALES' ? 'text-slate-900' : 'text-rose-600'}`}>
                    {t.type === 'SALES' ? '+' : '-'}৳{t.totalAmount}
                  </span>
                  <span className="block text-xs font-semibold text-slate-400">{t.status}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="rounded-3xl bg-slate-900 p-8 shadow-xl text-white">
          <h2 className="text-lg font-bold mb-6 text-white">Quick Actions</h2>
          <div className="space-y-4">
            <button onClick={() => router.push("/retail-pos/possales/manage?mode=create")} className="w-full flex items-center justify-between bg-white/10 hover:bg-white/20 transition-colors p-4 rounded-2xl font-bold">
              <span>New POS Sale</span>
              <ShoppingCart size={18} />
            </button>
            <button onClick={() => router.push("/retail-pos/posreturn/manage?mode=create")} className="w-full flex items-center justify-between bg-white/10 hover:bg-white/20 transition-colors p-4 rounded-2xl font-bold text-rose-200">
              <span>Process Return</span>
              <ArrowRight size={18} />
            </button>
          </div>
        </div>
      </div>

    </div>
  );
}
