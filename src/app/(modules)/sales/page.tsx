"use client";

import React, { useEffect, useState } from "react";
import { DollarSign, ReceiptText, Tag, Activity } from "lucide-react";
import { fetchDailySalesReport } from "@/services/sales/sales-report-service";
import type { DailySalesReportDto } from "@/types/sales/sales-report";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
} from "recharts";

export default function SalesDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [dailyData, setDailyData] = useState<DailySalesReportDto[]>([]);
  const [stats, setStats] = useState({
    totalRevenue: 0,
    totalInvoices: 0,
    totalDiscounts: 0,
    daysWithSales: 0,
  });

  useEffect(() => {
    async function loadStats() {
      try {
        const data = await fetchDailySalesReport();
        
        let totalRevenue = 0;
        let totalInvoices = 0;
        let totalDiscounts = 0;

        data.forEach((day: DailySalesReportDto) => {
          totalRevenue += (day.totalRevenue || 0);
          totalInvoices += (day.invoiceCount || 0);
          totalDiscounts += (day.totalDiscounts || 0);
        });

        setStats({
          totalRevenue,
          totalInvoices,
          totalDiscounts,
          daysWithSales: data.length,
        });
        setDailyData(data);
      } catch (err) {
        console.error("Failed to load sales stats:", err);
      } finally {
        setLoading(false);
      }
    }
    
    loadStats();
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 p-10 font-sans">
      <div className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Sales Dashboard</h1>
        <p className="mt-1 text-sm text-slate-500">
          Overview of your sales performance and revenue trends.
        </p>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid gap-6 mb-8 md:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-4 mb-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-blue-600">
              <DollarSign size={24} />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">Total Revenue</p>
              <h3 className="text-2xl font-bold text-slate-800">
                {loading ? "..." : `$${stats.totalRevenue.toLocaleString()}`}
              </h3>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-4 mb-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
              <ReceiptText size={24} />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">Total Invoices</p>
              <h3 className="text-2xl font-bold text-slate-800">
                {loading ? "..." : stats.totalInvoices.toLocaleString()}
              </h3>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-4 mb-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
              <Tag size={24} />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">Total Discounts</p>
              <h3 className="text-2xl font-bold text-slate-800">
                {loading ? "..." : `$${stats.totalDiscounts.toLocaleString()}`}
              </h3>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-4 mb-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <Activity size={24} />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">Active Days</p>
              <h3 className="text-2xl font-bold text-slate-800">
                {loading ? "..." : stats.daysWithSales}
              </h3>
            </div>
          </div>
        </div>
      </div>

      {/* Revenue Chart */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-800 mb-6">Revenue Trend</h2>
        {loading ? (
          <div className="h-80 w-full flex items-center justify-center text-slate-400">
            Loading chart...
          </div>
        ) : dailyData.length === 0 ? (
          <div className="h-80 w-full flex items-center justify-center text-slate-400 border border-dashed border-slate-200 rounded-lg">
            No sales data available to chart.
          </div>
        ) : (
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailyData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis 
                  dataKey="invoiceDate" 
                  tick={{ fill: '#64748b', fontSize: 12 }} 
                  tickLine={false} 
                  axisLine={false} 
                  minTickGap={30}
                />
                <YAxis 
                  tick={{ fill: '#64748b', fontSize: 12 }} 
                  tickLine={false} 
                  axisLine={false} 
                  tickFormatter={(value) => `$${value}`} 
                />
                <RechartsTooltip 
                  contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  formatter={(value: number) => [`$${(value || 0).toLocaleString()}`, 'Revenue']}
                  labelStyle={{ color: '#64748b', marginBottom: '4px' }}
                />
                <Area 
                  type="monotone" 
                  dataKey="totalRevenue" 
                  name="Daily Revenue" 
                  stroke="#2563eb" 
                  strokeWidth={3} 
                  fillOpacity={1} 
                  fill="url(#colorRevenue)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
