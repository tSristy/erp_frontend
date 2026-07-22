"use client";

import React from "react";
import { Users, Briefcase, TrendingUp, DollarSign, ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";

export default function SalesCrmDashboard() {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-slate-50 p-10 font-sans">
      <div className="mb-10">
        <h1 className="text-3xl font-black tracking-tight text-slate-900">Sales CRM</h1>
        <p className="text-sm font-medium text-slate-500 mt-1">Monitor your sales pipeline and lead conversions.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
        <div className="rounded-3xl bg-white p-6 shadow-sm border border-slate-100 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-bold text-slate-500 uppercase tracking-wider">New Leads</span>
            <div className="p-2 bg-blue-100 text-blue-600 rounded-xl"><Users size={20} /></div>
          </div>
          <div>
            <span className="text-4xl font-black text-slate-900">142</span>
            <div className="flex items-center gap-1 mt-2 text-sm font-bold text-blue-500">
              <span>This Month</span>
            </div>
          </div>
        </div>

        <div className="rounded-3xl bg-white p-6 shadow-sm border border-slate-100 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-bold text-slate-500 uppercase tracking-wider">Opportunities</span>
            <div className="p-2 bg-orange-100 text-orange-600 rounded-xl"><Briefcase size={20} /></div>
          </div>
          <div>
            <span className="text-4xl font-black text-slate-900">28</span>
            <div className="flex items-center gap-1 mt-2 text-sm font-bold text-orange-500">
              <span>Active Deals</span>
            </div>
          </div>
        </div>

        <div className="rounded-3xl bg-white p-6 shadow-sm border border-slate-100 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-bold text-slate-500 uppercase tracking-wider">Pipeline Value</span>
            <div className="p-2 bg-emerald-100 text-emerald-600 rounded-xl"><DollarSign size={20} /></div>
          </div>
          <div>
            <span className="text-4xl font-black text-slate-900">$450k</span>
            <div className="flex items-center gap-1 mt-2 text-sm font-bold text-emerald-500">
              <span>Estimated</span>
            </div>
          </div>
        </div>

        <div className="rounded-3xl bg-white p-6 shadow-sm border border-slate-100 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-bold text-slate-500 uppercase tracking-wider">Win Rate</span>
            <div className="p-2 bg-purple-100 text-purple-600 rounded-xl"><TrendingUp size={20} /></div>
          </div>
          <div>
            <span className="text-4xl font-black text-slate-900">32%</span>
            <div className="flex items-center gap-1 mt-2 text-sm font-bold text-purple-500">
              <span>+4% vs Last Qtr</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 rounded-3xl bg-white p-8 shadow-sm border border-slate-100">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-bold text-slate-900">Recent Pipeline Activity</h2>
          </div>
          <div className="space-y-4">
            {[1,2,3].map((_, idx) => (
              <div key={idx} className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 border border-slate-100">
                <div className="flex items-center gap-4">
                  <div className="h-10 w-10 rounded-full flex items-center justify-center font-bold text-sm bg-emerald-100 text-emerald-700">
                    W
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900">Enterprise License Deal</h3>
                    <p className="text-xs font-semibold text-slate-500">Closed Won - Acme Corp</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="font-black text-slate-900">$120,000</span>
                  <span className="block text-xs font-semibold text-emerald-500">Yesterday</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-3xl bg-slate-900 p-8 shadow-xl text-white">
          <h2 className="text-lg font-bold mb-6 text-white">Quick Links</h2>
          <div className="space-y-4">
            <button onClick={() => router.push("/sales-crm/leads")} className="w-full flex items-center justify-between bg-white/10 hover:bg-white/20 transition-colors p-4 rounded-2xl font-bold">
              <span>View Leads</span>
              <ArrowRight size={18} />
            </button>
            <button onClick={() => router.push("/sales-crm/opportunities")} className="w-full flex items-center justify-between bg-white/10 hover:bg-white/20 transition-colors p-4 rounded-2xl font-bold">
              <span>Manage Opportunities</span>
              <ArrowRight size={18} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
