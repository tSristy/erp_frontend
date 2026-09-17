"use client";

import React, { useEffect, useState } from "react";
import { Users, Briefcase, TrendingUp, DollarSign, ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { fetchLeads } from "@/services/sales-crm/lead-service";
import { fetchOpportunities } from "@/services/sales-crm/opportunity-service";
import type { OpportunityRecord } from "@/types/sales-crm/opportunity";

export default function SalesCrmDashboard() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    newLeads: 0,
    activeOpportunities: 0,
    pipelineValue: 0,
    winRate: 0,
    recentWonDeals: [] as OpportunityRecord[],
  });

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [leads, opportunities] = await Promise.all([
          fetchLeads(),
          fetchOpportunities(),
        ]);

        // Calculate New Leads
        const newLeads = leads.filter((lead) => lead.status === "NEW").length;

        // Calculate Active Opportunities
        const activeOpps = opportunities.filter((opportunity) => opportunity.stage !== "CLOSED_WON" && opportunity.stage !== "CLOSED_LOST");
        const activeOpportunities = activeOpps.length;

        // Calculate Pipeline Value (sum of active opportunities)
        const pipelineValue = activeOpps.reduce((sum, opportunity) => sum + (Number(opportunity.amount) || 0), 0);

        // Calculate Win Rate
        const wonOpps = opportunities.filter((opportunity) => opportunity.stage === "CLOSED_WON");
        const lostOpps = opportunities.filter((opportunity) => opportunity.stage === "CLOSED_LOST");
        const totalClosed = wonOpps.length + lostOpps.length;
        const winRate = totalClosed > 0 ? Math.round((wonOpps.length / totalClosed) * 100) : 0;

        // Recent Won Deals (latest 3)
        // Sort won deals by ID descending as a proxy for newest (since there is no updatedAt readily parsed here)
        const recentWonDeals = [...wonOpps].sort((a, b) => Number(b.id) - Number(a.id)).slice(0, 3);

        setStats({
          newLeads,
          activeOpportunities,
          pipelineValue,
          winRate,
          recentWonDeals,
        });
      } catch (error) {
        console.error("Failed to fetch dashboard data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 p-10 font-sans">
      <div className="mb-10">
        <h1 className="text-3xl font-black tracking-tight text-slate-900">Sales CRM</h1>
        <p className="text-sm font-medium text-slate-500 mt-1">Monitor your sales pipeline and lead conversions.</p>
      </div>

      {loading ? (
        <div className="flex justify-center p-10">
          <div className="animate-spin h-8 w-8 border-4 border-indigo-600 border-t-transparent rounded-full"></div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
            <div className="rounded-3xl bg-white p-6 shadow-sm border border-slate-100 flex flex-col justify-between">
              <div className="flex items-center justify-between mb-4">
                <span className="text-sm font-bold text-slate-500 uppercase tracking-wider">New Leads</span>
                <div className="p-2 bg-blue-100 text-blue-600 rounded-xl"><Users size={20} /></div>
              </div>
              <div>
                <span className="text-4xl font-black text-slate-900">{stats.newLeads}</span>
                <div className="flex items-center gap-1 mt-2 text-sm font-bold text-blue-500">
                  <span>Currently New</span>
                </div>
              </div>
            </div>

            <div className="rounded-3xl bg-white p-6 shadow-sm border border-slate-100 flex flex-col justify-between">
              <div className="flex items-center justify-between mb-4">
                <span className="text-sm font-bold text-slate-500 uppercase tracking-wider">Opportunities</span>
                <div className="p-2 bg-orange-100 text-orange-600 rounded-xl"><Briefcase size={20} /></div>
              </div>
              <div>
                <span className="text-4xl font-black text-slate-900">{stats.activeOpportunities}</span>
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
                <span className="text-4xl font-black text-slate-900">${stats.pipelineValue.toLocaleString()}</span>
                <div className="flex items-center gap-1 mt-2 text-sm font-bold text-emerald-500">
                  <span>Estimated Total</span>
                </div>
              </div>
            </div>

            <div className="rounded-3xl bg-white p-6 shadow-sm border border-slate-100 flex flex-col justify-between">
              <div className="flex items-center justify-between mb-4">
                <span className="text-sm font-bold text-slate-500 uppercase tracking-wider">Win Rate</span>
                <div className="p-2 bg-purple-100 text-purple-600 rounded-xl"><TrendingUp size={20} /></div>
              </div>
              <div>
                <span className="text-4xl font-black text-slate-900">{stats.winRate}%</span>
                <div className="flex items-center gap-1 mt-2 text-sm font-bold text-purple-500">
                  <span>Of Closed Deals</span>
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
                {stats.recentWonDeals.length > 0 ? (
                  stats.recentWonDeals.map((deal, idx) => (
                    <div key={idx} className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 border border-slate-100">
                      <div className="flex items-center gap-4">
                        <div className="h-10 w-10 rounded-full flex items-center justify-center font-bold text-sm bg-emerald-100 text-emerald-700">
                          W
                        </div>
                        <div>
                          <h3 className="font-bold text-slate-900">{deal.name}</h3>
                          <p className="text-xs font-semibold text-slate-500">Closed Won</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="font-black text-slate-900">${Number(deal.amount || 0).toLocaleString()}</span>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-6 text-center text-sm font-medium text-slate-500 bg-slate-50 rounded-2xl border border-slate-100">
                    No recently closed deals found.
                  </div>
                )}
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
                <button onClick={() => router.push("/sales-crm/interactions")} className="w-full flex items-center justify-between bg-white/10 hover:bg-white/20 transition-colors p-4 rounded-2xl font-bold">
                  <span>Log Interactions</span>
                  <ArrowRight size={18} />
                </button>
                <button onClick={() => router.push("/sales-crm/loyalty")} className="w-full flex items-center justify-between bg-white/10 hover:bg-white/20 transition-colors p-4 rounded-2xl font-bold">
                  <span>Loyalty Programs</span>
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
