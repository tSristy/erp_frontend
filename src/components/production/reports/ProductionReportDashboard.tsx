"use client";

import React, { useState, useEffect } from "react";
import { Calendar, RefreshCw, Download, Filter } from "lucide-react";
import {
  fetchDailyProductionReport,
  fetchProductProductionReport,
  fetchProductionStatusReport,
  fetchProductionYieldReport,
  fetchBomUsageReport,
} from "@/services/production/production-report-service";
import type {
  DailyProductionReportDto,
  ProductProductionReportDto,
  ProductionStatusReportDto,
  ProductionYieldReportDto,
  BomUsageReportDto,
} from "@/types/production/production-report";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
} from "recharts";

type ReportType = "daily" | "product" | "status" | "yield" | "bom";

export default function ProductionReportDashboard() {
  const [activeTab, setActiveTab] = useState<ReportType>("daily");
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Data states
  const [dailyData, setDailyData] = useState<DailyProductionReportDto[]>([]);
  const [productData, setProductData] = useState<ProductProductionReportDto[]>([]);
  const [statusData, setStatusData] = useState<ProductionStatusReportDto[]>([]);
  const [yieldData, setYieldData] = useState<ProductionYieldReportDto[]>([]);
  const [bomData, setBomData] = useState<BomUsageReportDto[]>([]);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      if (activeTab === "daily") {
        setDailyData(await fetchDailyProductionReport(startDate, endDate));
      } else if (activeTab === "product") {
        setProductData(await fetchProductProductionReport(startDate, endDate));
      } else if (activeTab === "status") {
        setStatusData(await fetchProductionStatusReport(startDate, endDate));
      } else if (activeTab === "yield") {
        setYieldData(await fetchProductionYieldReport(startDate, endDate));
      } else if (activeTab === "bom") {
        setBomData(await fetchBomUsageReport(startDate, endDate));
      }
    } catch (err: any) {
      setError(err.message || "Failed to load report data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-react-hooks/exhaustive-deps
  }, [activeTab]);

  const tabs: { id: ReportType; label: string }[] = [
    { id: "daily", label: "Daily Production" },
    { id: "product", label: "By Product" },
    { id: "status", label: "By Status" },
    { id: "yield", label: "Production Yield" },
    { id: "bom", label: "BOM Usage" },
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* Controls */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 flex flex-wrap gap-4 items-end justify-between">
        <div className="flex flex-wrap gap-4 items-end">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-slate-500">Start Date</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Calendar className="h-4 w-4 text-slate-400" />
              </div>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="pl-10 h-10 w-44 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-amber-500 focus:border-amber-500 outline-none transition-all"
              />
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-slate-500">End Date</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Calendar className="h-4 w-4 text-slate-400" />
              </div>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="pl-10 h-10 w-44 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-amber-500 focus:border-amber-500 outline-none transition-all"
              />
            </div>
          </div>
          <button
            onClick={loadData}
            className="h-10 px-4 bg-amber-600 hover:bg-amber-700 text-white text-sm font-medium rounded-lg flex items-center gap-2 transition-colors"
          >
            <Filter className="h-4 w-4" />
            Apply Filters
          </button>
        </div>

        <button className="h-10 px-4 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-sm font-medium rounded-lg flex items-center gap-2 transition-colors shadow-sm">
          <Download className="h-4 w-4" />
          Export CSV
        </button>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="flex overflow-x-auto border-b border-slate-200 hide-scrollbar">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-6 py-3.5 text-sm font-medium whitespace-nowrap transition-colors relative ${
                activeTab === tab.id ? "text-amber-600 bg-amber-50/50" : "text-slate-500 hover:text-slate-800 hover:bg-slate-50"
              }`}
            >
              {tab.label}
              {activeTab === tab.id && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-amber-600" />
              )}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="p-6">
          {loading ? (
            <div className="flex items-center justify-center py-24 text-slate-400">
              <RefreshCw className="h-6 w-6 animate-spin mr-2" />
              <span>Loading report data...</span>
            </div>
          ) : error ? (
            <div className="p-4 bg-red-50 text-red-600 rounded-lg border border-red-100">
              {error}
            </div>
          ) : (
            <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
              {activeTab === "daily" && <DailyReportView data={dailyData} />}
              {activeTab === "product" && <ProductReportView data={productData} />}
              {activeTab === "status" && <StatusReportView data={statusData} />}
              {activeTab === "yield" && <YieldReportView data={yieldData} />}
              {activeTab === "bom" && <BomReportView data={bomData} />}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// --- Report Views ---

function DailyReportView({ data }: { data: DailyProductionReportDto[] }) {
  if (!data?.length) return <EmptyState />;
  
  const totalProduced = data.reduce((sum, d) => sum + d.totalProducedQuantity, 0);

  return (
    <div className="flex flex-col gap-6">
      <div className="bg-slate-50 p-4 rounded-lg border border-slate-100 flex gap-12">
        <div>
          <p className="text-sm text-slate-500 font-medium mb-1">Total Produced Units</p>
          <p className="text-2xl font-bold text-slate-800">{(totalProduced || 0).toLocaleString()}</p>
        </div>
        <div>
          <p className="text-sm text-slate-500 font-medium mb-1">Active Production Days</p>
          <p className="text-2xl font-bold text-slate-800">{data.length}</p>
        </div>
      </div>

      <div className="h-80 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
            <XAxis dataKey="orderDate" tick={{ fill: '#64748b', fontSize: 12 }} tickLine={false} axisLine={false} />
            <YAxis tick={{ fill: '#64748b', fontSize: 12 }} tickLine={false} axisLine={false} />
            <RechartsTooltip 
              contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
            />
            <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
            <Line type="monotone" dataKey="totalProducedQuantity" name="Produced Qty" stroke="#d97706" strokeWidth={3} dot={{ r: 4, fill: '#d97706', strokeWidth: 2, stroke: '#fff' }} activeDot={{ r: 6 }} />
            <Line type="monotone" dataKey="totalPlannedQuantity" name="Planned Qty" stroke="#94a3b8" strokeDasharray="5 5" strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <ReportTable 
        headers={["Date", "Orders", "Planned Quantity", "Produced Quantity"]}
        rows={data.map(d => [
          d.orderDate,
          d.orderCount,
          d.totalPlannedQuantity,
          <span key="prod" className="font-medium text-slate-800">{d.totalProducedQuantity}</span>
        ])}
      />
    </div>
  );
}

function ProductReportView({ data }: { data: ProductProductionReportDto[] }) {
  if (!data?.length) return <EmptyState />;
  return (
    <div className="flex flex-col gap-6">
      <div className="h-80 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data.slice(0, 15)} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
            <XAxis dataKey="productName" tick={{ fill: '#64748b', fontSize: 11 }} tickLine={false} axisLine={false} />
            <YAxis tick={{ fill: '#64748b', fontSize: 12 }} tickLine={false} axisLine={false} />
            <RechartsTooltip cursor={{ fill: '#f8fafc' }} contentStyle={{ borderRadius: '8px' }} />
            <Legend />
            <Bar dataKey="totalProducedQuantity" name="Produced Qty" fill="#d97706" radius={[4, 4, 0, 0]} />
            <Bar dataKey="totalPlannedQuantity" name="Planned Qty" fill="#cbd5e1" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <ReportTable 
        headers={["Product Code", "Product Name", "Orders", "Planned Qty", "Produced Qty"]}
        rows={data.map(d => [
          d.productCode,
          d.productName,
          d.orderCount,
          d.totalPlannedQuantity,
          d.totalProducedQuantity
        ])}
      />
    </div>
  );
}

function StatusReportView({ data }: { data: ProductionStatusReportDto[] }) {
  if (!data?.length) return <EmptyState />;
  
  const COLORS: Record<string, string> = {
    PLANNED: "#94a3b8", // slate-400
    IN_PROGRESS: "#3b82f6", // blue-500
    COMPLETED: "#10b981", // emerald-500
    CANCELLED: "#ef4444" // red-500
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="h-80 w-full flex items-center justify-center">
        <ResponsiveContainer width="50%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={60}
              outerRadius={100}
              paddingAngle={5}
              dataKey="orderCount"
              nameKey="status"
              label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[entry.status] || "#94a3b8"} />
              ))}
            </Pie>
            <RechartsTooltip />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <ReportTable 
        headers={["Status", "Orders", "Planned Qty", "Produced Qty"]}
        rows={data.map(d => [
          <span key="status" className="font-medium text-slate-700">{d.status}</span>,
          d.orderCount,
          d.totalPlannedQuantity,
          d.totalProducedQuantity
        ])}
      />
    </div>
  );
}

function YieldReportView({ data }: { data: ProductionYieldReportDto[] }) {
  if (!data?.length) return <EmptyState />;
  return (
    <ReportTable 
      headers={["Product Code", "Product Name", "Planned Qty", "Produced Qty", "Yield %"]}
      rows={data.map(d => {
        const yieldValue = d.yieldPercentage || 0;
        return [
          d.productCode,
          d.productName,
          d.totalPlannedQuantity,
          d.totalProducedQuantity,
          <span key="yield" className={yieldValue >= 100 ? "text-emerald-600 font-medium" : "text-amber-600 font-medium"}>
            {yieldValue.toFixed(2)}%
          </span>
        ];
      })}
    />
  );
}

function BomReportView({ data }: { data: BomUsageReportDto[] }) {
  if (!data?.length) return <EmptyState />;
  return (
    <ReportTable 
      headers={["Raw Material Code", "Raw Material Name", "Total Theoretical Usage"]}
      rows={data.map(d => [
        d.rawMaterialCode,
        d.rawMaterialName,
        <span key="qty" className="font-medium text-slate-800">{d.totalTheoreticalUsage?.toFixed(4) || "0"}</span>
      ])}
    />
  );
}

// --- Common UI Components ---

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-20 bg-slate-50 border border-slate-100 rounded-lg border-dashed">
      <div className="h-12 w-12 bg-white rounded-full flex items-center justify-center shadow-sm mb-3">
        <Filter className="h-6 w-6 text-slate-300" />
      </div>
      <p className="text-slate-600 font-medium">No data found</p>
      <p className="text-sm text-slate-400 mt-1">Try adjusting your date range filters.</p>
    </div>
  );
}

function ReportTable({ headers, rows }: { headers: string[], rows: React.ReactNode[][] }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200">
      <table className="w-full text-sm text-left">
        <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
          <tr>
            {headers.map((h, i) => (
              <th key={i} className="px-6 py-3.5 font-medium whitespace-nowrap">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((row, i) => (
            <tr key={i} className="bg-white hover:bg-slate-50/50 transition-colors">
              {row.map((cell, j) => (
                <td key={j} className="px-6 py-4 text-slate-700 whitespace-nowrap">{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
