"use client";

import React from "react";
import { Factory, Activity, Layers, Wrench, ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";

export default function ManufacturingDashboard() {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-slate-50 p-10 font-sans">
      <div className="mb-10">
        <h1 className="text-3xl font-black tracking-tight text-slate-900">Manufacturing Hub</h1>
        <p className="text-sm font-medium text-slate-500 mt-1">Monitor production runs and factory performance.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
        <div className="rounded-3xl bg-white p-6 shadow-sm border border-slate-100 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-bold text-slate-500 uppercase tracking-wider">Active Orders</span>
            <div className="p-2 bg-indigo-100 text-indigo-600 rounded-xl"><Factory size={20} /></div>
          </div>
          <div>
            <span className="text-4xl font-black text-slate-900">12</span>
            <div className="flex items-center gap-1 mt-2 text-sm font-bold text-indigo-500">
              <span>In Production</span>
            </div>
          </div>
        </div>

        <div className="rounded-3xl bg-white p-6 shadow-sm border border-slate-100 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-bold text-slate-500 uppercase tracking-wider">Produced Today</span>
            <div className="p-2 bg-emerald-100 text-emerald-600 rounded-xl"><Layers size={20} /></div>
          </div>
          <div>
            <span className="text-4xl font-black text-slate-900">1,402</span>
            <div className="flex items-center gap-1 mt-2 text-sm font-bold text-emerald-500">
              <span>Finished Goods</span>
            </div>
          </div>
        </div>

        <div className="rounded-3xl bg-white p-6 shadow-sm border border-slate-100 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-bold text-slate-500 uppercase tracking-wider">Efficiency</span>
            <div className="p-2 bg-blue-100 text-blue-600 rounded-xl"><Activity size={20} /></div>
          </div>
          <div>
            <span className="text-4xl font-black text-slate-900">94%</span>
            <div className="flex items-center gap-1 mt-2 text-sm font-bold text-blue-500">
              <span>OEE Score</span>
            </div>
          </div>
        </div>

        <div className="rounded-3xl bg-white p-6 shadow-sm border border-slate-100 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-bold text-slate-500 uppercase tracking-wider">Maintenance</span>
            <div className="p-2 bg-orange-100 text-orange-600 rounded-xl"><Wrench size={20} /></div>
          </div>
          <div>
            <span className="text-4xl font-black text-slate-900">2</span>
            <div className="flex items-center gap-1 mt-2 text-sm font-bold text-orange-500">
              <span>Machines Down</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 rounded-3xl bg-white p-8 shadow-sm border border-slate-100">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-bold text-slate-900">Active Production Orders</h2>
          </div>
          <div className="space-y-4">
            {[1,2].map((_, idx) => (
              <div key={idx} className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 border border-slate-100">
                <div className="flex items-center gap-4">
                  <div className="h-10 w-10 rounded-full flex items-center justify-center font-bold text-sm bg-indigo-100 text-indigo-700">
                    M
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900">MO-2024-00{idx+1}</h3>
                    <p className="text-xs font-semibold text-slate-500">Producing: Premium Widgets</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="font-black text-slate-900">45% Complete</span>
                  <div className="w-24 h-2 bg-slate-200 rounded-full mt-2 overflow-hidden">
                     <div className="h-full bg-indigo-500 w-[45%]" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-3xl bg-slate-900 p-8 shadow-xl text-white">
          <h2 className="text-lg font-bold mb-6 text-white">Quick Links</h2>
          <div className="space-y-4">
            <button onClick={() => router.push("/manufacturing/orders")} className="w-full flex items-center justify-between bg-white/10 hover:bg-white/20 transition-colors p-4 rounded-2xl font-bold">
              <span>Manufacturing Orders</span>
              <ArrowRight size={18} />
            </button>
            <button onClick={() => router.push("/manufacturing/billofmaterials")} className="w-full flex items-center justify-between bg-white/10 hover:bg-white/20 transition-colors p-4 rounded-2xl font-bold">
              <span>Bill of Materials</span>
              <ArrowRight size={18} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
