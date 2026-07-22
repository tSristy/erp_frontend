"use client";

import React from "react";
import { Headphones, Clock, CheckCircle2, AlertCircle, ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";

export default function ServiceCrmDashboard() {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-slate-50 p-10 font-sans">
      <div className="mb-10">
        <h1 className="text-3xl font-black tracking-tight text-slate-900">Service CRM</h1>
        <p className="text-sm font-medium text-slate-500 mt-1">Manage customer support, maintenance, and tickets.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
        <div className="rounded-3xl bg-white p-6 shadow-sm border border-slate-100 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-bold text-slate-500 uppercase tracking-wider">Open Tickets</span>
            <div className="p-2 bg-rose-100 text-rose-600 rounded-xl"><AlertCircle size={20} /></div>
          </div>
          <div>
            <span className="text-4xl font-black text-slate-900">45</span>
            <div className="flex items-center gap-1 mt-2 text-sm font-bold text-rose-500">
              <span>12 High Priority</span>
            </div>
          </div>
        </div>

        <div className="rounded-3xl bg-white p-6 shadow-sm border border-slate-100 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-bold text-slate-500 uppercase tracking-wider">Resolved</span>
            <div className="p-2 bg-emerald-100 text-emerald-600 rounded-xl"><CheckCircle2 size={20} /></div>
          </div>
          <div>
            <span className="text-4xl font-black text-slate-900">128</span>
            <div className="flex items-center gap-1 mt-2 text-sm font-bold text-emerald-500">
              <span>This Week</span>
            </div>
          </div>
        </div>

        <div className="rounded-3xl bg-white p-6 shadow-sm border border-slate-100 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-bold text-slate-500 uppercase tracking-wider">Avg Resolution</span>
            <div className="p-2 bg-blue-100 text-blue-600 rounded-xl"><Clock size={20} /></div>
          </div>
          <div>
            <span className="text-4xl font-black text-slate-900">4.2h</span>
            <div className="flex items-center gap-1 mt-2 text-sm font-bold text-blue-500">
              <span>-1.5h vs Last Week</span>
            </div>
          </div>
        </div>

        <div className="rounded-3xl bg-white p-6 shadow-sm border border-slate-100 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-bold text-slate-500 uppercase tracking-wider">Active Agents</span>
            <div className="p-2 bg-purple-100 text-purple-600 rounded-xl"><Headphones size={20} /></div>
          </div>
          <div>
            <span className="text-4xl font-black text-slate-900">8</span>
            <div className="flex items-center gap-1 mt-2 text-sm font-bold text-slate-400">
              <span>Currently Online</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 rounded-3xl bg-white p-8 shadow-sm border border-slate-100">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-bold text-slate-900">Recent Service Requests</h2>
          </div>
          <div className="space-y-4">
            {[1,2,3].map((_, idx) => (
              <div key={idx} className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 border border-slate-100">
                <div className="flex items-center gap-4">
                  <div className="h-10 w-10 rounded-full flex items-center justify-center font-bold text-sm bg-rose-100 text-rose-700">
                    !
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900">Equipment Failure - CNC Machine</h3>
                    <p className="text-xs font-semibold text-slate-500">High Priority - Acme Corp</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="block text-xs font-bold text-slate-400">Opened 2h ago</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-3xl bg-slate-900 p-8 shadow-xl text-white">
          <h2 className="text-lg font-bold mb-6 text-white">Quick Links</h2>
          <div className="space-y-4">
            <button onClick={() => router.push("/service-crm/servicerequests")} className="w-full flex items-center justify-between bg-white/10 hover:bg-white/20 transition-colors p-4 rounded-2xl font-bold">
              <span>Service Requests</span>
              <ArrowRight size={18} />
            </button>
            <button onClick={() => router.push("/service-crm/maintenanceschedules")} className="w-full flex items-center justify-between bg-white/10 hover:bg-white/20 transition-colors p-4 rounded-2xl font-bold">
              <span>Maintenance Schedules</span>
              <ArrowRight size={18} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
