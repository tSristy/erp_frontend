"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, FileText } from "lucide-react";
import { fetchMenusAction } from "@/app/actions";

export default function FinanceReportsPage() {
  const [reportMenus, setReportMenus] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMenusAction("finance")
      .then((data) => {
        const reports = data.filter((m: any) => {
          // Include only menus explicitly flagged as reports
          const isReport = m.isReportMenu === true;
          // Exclude the main dashboard link itself, just in case
          const isNotDashboard = m.path !== "finance/reports" && m.path !== "/finance/reports";
          return isReport && isNotDashboard;
        });
        
        // Ensure no duplicates and sort by displayOrder
        const uniqueReports = Array.from(new Map(reports.map((item: any) => [item.path, item])).values())
                                   .sort((a: any, b: any) => a.displayOrder - b.displayOrder);
        
        setReportMenus(uniqueReports);
      })
      .catch((err) => console.error("Failed to load reports", err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 p-8 font-sans">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Finance Reports</h1>
          <p className="mt-1 text-sm font-medium text-slate-500">
            Comprehensive financial statements, ledgers, and operational analytics.
          </p>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="animate-pulse rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
                <div className="mb-4 h-12 w-12 rounded-xl bg-slate-100"></div>
                <div className="mb-2 h-5 w-3/4 rounded bg-slate-100"></div>
                <div className="h-4 w-1/2 rounded bg-slate-100"></div>
              </div>
            ))}
          </div>
        ) : reportMenus.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-100 bg-white py-24 shadow-sm">
            <FileText size={48} className="mb-4 text-slate-200" strokeWidth={1} />
            <h3 className="text-lg font-bold text-slate-700">No Reports Found</h3>
            <p className="mt-1 text-sm font-medium text-slate-500">
              There are no reports mapped to your user role in the database.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {reportMenus.map((menu) => {
              const href = menu.path.startsWith("/") ? menu.path : `/${menu.path}`;
              
              return (
                <Link
                  key={menu.id}
                  href={href}
                  className="group relative flex flex-col rounded-2xl border border-slate-100 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-accent-blue/30 hover:shadow-lg hover:shadow-accent-blue/5"
                >
                  <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-accent-blue transition-colors duration-300 group-hover:bg-accent-blue group-hover:text-white">
                    <FileText size={24} />
                  </div>
                  
                  <h3 className="mb-2 text-lg font-bold text-slate-900 group-hover:text-accent-blue transition-colors">
                    {menu.name}
                  </h3>
                  <p className="text-sm text-slate-500 line-clamp-2">
                    View detailed {menu.name.toLowerCase()} metrics, data, and analytics.
                  </p>
                  
                  <div className="mt-6 flex items-center text-sm font-semibold text-accent-blue opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                    Generate Report <ArrowRight size={16} className="ml-1" />
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
