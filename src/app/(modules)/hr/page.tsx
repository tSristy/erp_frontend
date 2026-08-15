"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeftRight,
  ArrowRight,
  BadgeCheck,
  Banknote,
  CalendarCheck,
  CalendarDays,
  CalendarOff,
  ClipboardCheck,
  Fingerprint,
  FileText,
  ReceiptText,
  Landmark,
  MapPinned,
  Clock,
  Percent,
  Smartphone,
  TrendingUp,
  UserCheck,
  UserRound,
  BarChart2,
  Users,
  Building,
  FileClock,
  Briefcase,
} from "lucide-react";
import { fetchEmployees } from "@/services/hr/employee-service";
import { fetchDepartments } from "@/services/hr/department-service";

export default function HrDashboardPage() {
  const [stats, setStats] = useState({
    totalEmployees: 0,
    totalDepartments: 0,
    activeShifts: 0,
    pendingLeaves: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadStats() {
      try {
        const [empRes, deptRes] = await Promise.all([
          fetchEmployees({ limit: 1 }),
          fetchDepartments({ limit: 1 }),
        ]);

        setStats({
          totalEmployees: empRes.total || 0,
          totalDepartments: deptRes.total || 0,
          activeShifts: 3, // Mock data since no aggregated shift endpoint yet
          pendingLeaves: 5, // Mock data since no aggregated leave endpoint yet
        });
      } catch (err) {
        console.error("Failed to load HR stats:", err);
      } finally {
        setLoading(false);
      }
    }

    loadStats();
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 p-10 font-sans">
      <div className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          HR Dashboard
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Overview of your human resources, attendance, and payroll operations.
        </p>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid gap-6 mb-8 md:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-4 mb-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-blue-600">
              <Users size={24} />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">
                Total Employees
              </p>
              <h3 className="text-2xl font-bold text-slate-800">
                {loading ? "..." : stats.totalEmployees.toLocaleString()}
              </h3>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-4 mb-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
              <Building size={24} />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">Departments</p>
              <h3 className="text-2xl font-bold text-slate-800">
                {loading ? "..." : stats.totalDepartments.toLocaleString()}
              </h3>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-4 mb-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
              <FileClock size={24} />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">
                Pending Leaves
              </p>
              <h3 className="text-2xl font-bold text-slate-800">
                {loading ? "..." : stats.pendingLeaves.toLocaleString()}
              </h3>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-4 mb-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <Clock size={24} />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">
                Active Shifts
              </p>
              <h3 className="text-2xl font-bold text-slate-800">
                {loading ? "..." : stats.activeShifts}
              </h3>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
