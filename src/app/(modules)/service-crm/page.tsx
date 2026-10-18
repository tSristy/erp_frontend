"use client";

import React, { useEffect, useState } from "react";
import { CalendarClock, CheckCircle2, AlertCircle, ArrowRight, FileText } from "lucide-react";
import { useRouter } from "next/navigation";
import { fetchServiceRequests } from "@/services/service-crm/service-request-service";
import { fetchServiceEstimates } from "@/services/service-crm/service-estimate-service";
import { fetchMaintenanceSchedules } from "@/services/service-crm/maintenance-schedule-service";
import type { ServiceRequestRecord } from "@/types/service-crm/service-request";

export default function ServiceCrmDashboard() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    openRequests: 0,
    resolvedRequests: 0,
    pendingEstimates: 0,
    upcomingMaintenance: 0,
    recentRequests: [] as ServiceRequestRecord[],
  });

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [requests, estimates, schedules] = await Promise.all([
          fetchServiceRequests(),
          fetchServiceEstimates(),
          fetchMaintenanceSchedules(),
        ]);

        const openRequests = requests.filter((request) => request.status === "OPEN" || request.status === "DIAGNOSIS" || request.status === "IN_PROGRESS" || request.status === "WAITING_PARTS").length;
        const resolvedRequests = requests.filter((request) => request.status === "RESOLVED" || request.status === "CLOSED").length;
        const pendingEstimates = estimates.filter((estimate) => estimate.status === "DRAFT" || estimate.status === "SENT").length;
        const upcomingMaintenance = schedules.filter((schedule) => schedule.status === "SCHEDULED").length;

        // Sort by ID descending as a proxy for newest
        const recentRequests = [...requests].sort((a, b) => Number(b.id) - Number(a.id)).slice(0, 3);

        setStats({
          openRequests,
          resolvedRequests,
          pendingEstimates,
          upcomingMaintenance,
          recentRequests,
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
        <h1 className="text-3xl font-black tracking-tight text-slate-900">Service CRM</h1>
        <p className="text-sm font-medium text-slate-500 mt-1">Manage customer support, maintenance, and tickets.</p>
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
                <span className="text-sm font-bold text-slate-500 uppercase tracking-wider">Active Tickets</span>
                <div className="p-2 bg-rose-100 text-rose-600 rounded-xl"><AlertCircle size={20} /></div>
              </div>
              <div>
                <span className="text-4xl font-black text-slate-900">{stats.openRequests}</span>
                <div className="flex items-center gap-1 mt-2 text-sm font-bold text-rose-500">
                  <span>Currently Open</span>
                </div>
              </div>
            </div>

            <div className="rounded-3xl bg-white p-6 shadow-sm border border-slate-100 flex flex-col justify-between">
              <div className="flex items-center justify-between mb-4">
                <span className="text-sm font-bold text-slate-500 uppercase tracking-wider">Resolved</span>
                <div className="p-2 bg-emerald-100 text-emerald-600 rounded-xl"><CheckCircle2 size={20} /></div>
              </div>
              <div>
                <span className="text-4xl font-black text-slate-900">{stats.resolvedRequests}</span>
                <div className="flex items-center gap-1 mt-2 text-sm font-bold text-emerald-500">
                  <span>Total Closed</span>
                </div>
              </div>
            </div>

            <div className="rounded-3xl bg-white p-6 shadow-sm border border-slate-100 flex flex-col justify-between">
              <div className="flex items-center justify-between mb-4">
                <span className="text-sm font-bold text-slate-500 uppercase tracking-wider">Pending Estimates</span>
                <div className="p-2 bg-blue-100 text-blue-600 rounded-xl"><FileText size={20} /></div>
              </div>
              <div>
                <span className="text-4xl font-black text-slate-900">{stats.pendingEstimates}</span>
                <div className="flex items-center gap-1 mt-2 text-sm font-bold text-blue-500">
                  <span>Awaiting Approval</span>
                </div>
              </div>
            </div>

            <div className="rounded-3xl bg-white p-6 shadow-sm border border-slate-100 flex flex-col justify-between">
              <div className="flex items-center justify-between mb-4">
                <span className="text-sm font-bold text-slate-500 uppercase tracking-wider">Scheduled Maint.</span>
                <div className="p-2 bg-purple-100 text-purple-600 rounded-xl"><CalendarClock size={20} /></div>
              </div>
              <div>
                <span className="text-4xl font-black text-slate-900">{stats.upcomingMaintenance}</span>
                <div className="flex items-center gap-1 mt-2 text-sm font-bold text-purple-500">
                  <span>Upcoming</span>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 rounded-3xl bg-white p-8 shadow-sm border border-slate-100">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-bold text-slate-900">Recent Service Orders</h2>
              </div>
              <div className="space-y-4">
                {stats.recentRequests.length > 0 ? (
                  stats.recentRequests.map((req, idx) => (
                    <div key={idx} className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 border border-slate-100">
                      <div className="flex items-center gap-4">
                        <div className={`h-10 w-10 rounded-full flex items-center justify-center font-bold text-sm ${req.priority === 'CRITICAL' ? 'bg-red-100 text-red-700' : req.priority === 'HIGH' ? 'bg-orange-100 text-orange-700' : 'bg-slate-200 text-slate-700'}`}>
                          !
                        </div>
                        <div>
                          <h3 className="font-bold text-slate-900 truncate max-w-xs">{req.issueDescription || "No Description"}</h3>
                          <p className="text-xs font-semibold text-slate-500">{req.priority} Priority - Status: {req.status}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="block text-xs font-bold text-slate-400">ID: #{req.id}</span>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-6 text-center text-sm font-medium text-slate-500 bg-slate-50 rounded-2xl border border-slate-100">
                    No recent service requests found.
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-3xl bg-slate-900 p-8 shadow-xl text-white">
              <h2 className="text-lg font-bold mb-6 text-white">Quick Links</h2>
              <div className="space-y-4">
                <button onClick={() => router.push("/service-crm/servicerequests")} className="w-full flex items-center justify-between bg-white/10 hover:bg-white/20 transition-colors p-4 rounded-2xl font-bold">
                  <span>Service Orders</span>
                  <ArrowRight size={18} />
                </button>
                <button onClick={() => router.push("/service-crm/registeredproducts")} className="w-full flex items-center justify-between bg-white/10 hover:bg-white/20 transition-colors p-4 rounded-2xl font-bold">
                  <span>Registered Products</span>
                  <ArrowRight size={18} />
                </button>
                <button onClick={() => router.push("/service-crm/maintenanceschedules")} className="w-full flex items-center justify-between bg-white/10 hover:bg-white/20 transition-colors p-4 rounded-2xl font-bold">
                  <span>Maintenance Schedules</span>
                  <ArrowRight size={18} />
                </button>
                <button onClick={() => router.push("/service-crm/serviceestimates")} className="w-full flex items-center justify-between bg-white/10 hover:bg-white/20 transition-colors p-4 rounded-2xl font-bold">
                  <span>Service Estimates</span>
                  <ArrowRight size={18} />
                </button>
                <button onClick={() => router.push("/service-crm/technician-stock")} className="w-full flex items-center justify-between bg-accent-blue/80 hover:bg-accent-blue transition-colors p-4 rounded-2xl font-bold">
                  <span>Technician Spare Parts Stock</span>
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
