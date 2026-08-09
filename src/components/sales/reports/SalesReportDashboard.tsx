"use client";

import React, { useState, useEffect } from "react";
import { Calendar, RefreshCw, Download, Filter } from "lucide-react";
import {
  fetchDailySalesReport,
  fetchCustomerSalesReport,
  fetchProductSalesReport,
  fetchWarehouseSalesReport,
  fetchSalespersonReport,
  fetchProfitabilityReport,
} from "@/services/sales/sales-report-service";
import type {
  DailySalesReportDto,
  CustomerSalesReportDto,
  ProductSalesReportDto,
  WarehouseSalesReportDto,
  SalespersonReportDto,
  ProfitabilityReportDto,
} from "@/types/sales/sales-report";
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
} from "recharts";

type ReportType = "daily" | "customer" | "product" | "warehouse" | "salesperson" | "profitability";

export default function SalesReportDashboard() {
  const [activeTab, setActiveTab] = useState<ReportType>("daily");
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Data states
  const [dailyData, setDailyData] = useState<DailySalesReportDto[]>([]);
  const [customerData, setCustomerData] = useState<CustomerSalesReportDto[]>([]);
  const [productData, setProductData] = useState<ProductSalesReportDto[]>([]);
  const [warehouseData, setWarehouseData] = useState<WarehouseSalesReportDto[]>([]);
  const [salespersonData, setSalespersonData] = useState<SalespersonReportDto[]>([]);
  const [profitabilityData, setProfitabilityData] = useState<ProfitabilityReportDto[]>([]);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      if (activeTab === "daily") {
        setDailyData(await fetchDailySalesReport(startDate, endDate));
      } else if (activeTab === "customer") {
        setCustomerData(await fetchCustomerSalesReport(startDate, endDate));
      } else if (activeTab === "product") {
        setProductData(await fetchProductSalesReport(startDate, endDate));
      } else if (activeTab === "warehouse") {
        setWarehouseData(await fetchWarehouseSalesReport(startDate, endDate));
      } else if (activeTab === "salesperson") {
        setSalespersonData(await fetchSalespersonReport(startDate, endDate));
      } else if (activeTab === "profitability") {
        setProfitabilityData(await fetchProfitabilityReport(startDate, endDate));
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
    { id: "daily", label: "Daily Sales" },
    { id: "customer", label: "By Customer" },
    { id: "product", label: "By Product" },
    { id: "warehouse", label: "By Warehouse" },
    { id: "salesperson", label: "By Salesperson" },
    { id: "profitability", label: "Profitability" },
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
                className="pl-10 h-10 w-44 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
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
                className="pl-10 h-10 w-44 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
              />
            </div>
          </div>
          <button
            onClick={loadData}
            className="h-10 px-4 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg flex items-center gap-2 transition-colors"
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
                activeTab === tab.id ? "text-blue-600 bg-blue-50/50" : "text-slate-500 hover:text-slate-800 hover:bg-slate-50"
              }`}
            >
              {tab.label}
              {activeTab === tab.id && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600" />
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
              {activeTab === "customer" && <CustomerReportView data={customerData} />}
              {activeTab === "product" && <ProductReportView data={productData} />}
              {activeTab === "warehouse" && <WarehouseReportView data={warehouseData} />}
              {activeTab === "salesperson" && <SalespersonReportView data={salespersonData} />}
              {activeTab === "profitability" && <ProfitabilityReportView data={profitabilityData} />}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// --- Report Views ---

function DailyReportView({ data }: { data: DailySalesReportDto[] }) {
  if (!data?.length) return <EmptyState />;
  
  const totalRev = data.reduce((sum, d) => sum + d.totalRevenue, 0);

  return (
    <div className="flex flex-col gap-6">
      <div className="bg-slate-50 p-4 rounded-lg border border-slate-100 flex gap-12">
        <div>
          <p className="text-sm text-slate-500 font-medium mb-1">Total Revenue</p>
          <p className="text-2xl font-bold text-slate-800">${(totalRev || 0).toLocaleString()}</p>
        </div>
        <div>
          <p className="text-sm text-slate-500 font-medium mb-1">Days with Sales</p>
          <p className="text-2xl font-bold text-slate-800">{data.length}</p>
        </div>
      </div>

      <div className="h-80 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
            <XAxis dataKey="invoiceDate" tick={{ fill: '#64748b', fontSize: 12 }} tickLine={false} axisLine={false} />
            <YAxis tick={{ fill: '#64748b', fontSize: 12 }} tickLine={false} axisLine={false} tickFormatter={(value) => `$${value}`} />
            <RechartsTooltip 
              contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
              formatter={(value: number) => [`$${(value || 0).toLocaleString()}`, 'Revenue']}
            />
            <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
            <Line type="monotone" dataKey="totalRevenue" name="Daily Revenue" stroke="#2563eb" strokeWidth={3} dot={{ r: 4, fill: '#2563eb', strokeWidth: 2, stroke: '#fff' }} activeDot={{ r: 6 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <ReportTable 
        headers={["Date", "Invoices", "Discounts", "Total Revenue"]}
        rows={data.map(d => [
          d.invoiceDate,
          d.invoiceCount,
          `$${(d.totalDiscounts || 0).toLocaleString()}`,
          <span key="rev" className="font-medium text-slate-800">${(d.totalRevenue || 0).toLocaleString()}</span>
        ])}
      />
    </div>
  );
}

function CustomerReportView({ data }: { data: CustomerSalesReportDto[] }) {
  if (!data?.length) return <EmptyState />;
  
  return (
    <div className="flex flex-col gap-6">
      <div className="h-80 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data.slice(0, 10)} layout="vertical" margin={{ top: 0, right: 0, left: 40, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#e2e8f0" />
            <XAxis type="number" tick={{ fill: '#64748b', fontSize: 12 }} tickLine={false} axisLine={false} />
            <YAxis type="category" dataKey="customerName" tick={{ fill: '#64748b', fontSize: 12 }} tickLine={false} axisLine={false} width={120} />
            <RechartsTooltip cursor={{ fill: '#f8fafc' }} contentStyle={{ borderRadius: '8px' }} />
            <Legend />
            <Bar dataKey="totalRevenue" name="Revenue ($)" fill="#0284c7" radius={[0, 4, 4, 0]} barSize={24} />
          </BarChart>
        </ResponsiveContainer>
        <p className="text-xs text-center text-slate-400 mt-2">Showing Top 10 Customers</p>
      </div>

      <ReportTable 
        headers={["Customer", "Invoices", "Total Revenue"]}
        rows={data.map(d => [
          d.customerName || `Customer #${d.customerId}`,
          d.invoiceCount,
          `$${(d.totalRevenue || 0).toLocaleString()}`
        ])}
      />
    </div>
  );
}

function ProductReportView({ data }: { data: ProductSalesReportDto[] }) {
  if (!data?.length) return <EmptyState />;
  return (
    <div className="flex flex-col gap-6">
      <div className="h-80 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data.slice(0, 15)} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
            <XAxis dataKey="productName" tick={{ fill: '#64748b', fontSize: 11 }} tickLine={false} axisLine={false} />
            <YAxis yAxisId="left" tick={{ fill: '#64748b', fontSize: 12 }} tickLine={false} axisLine={false} />
            <YAxis yAxisId="right" orientation="right" tick={{ fill: '#64748b', fontSize: 12 }} tickLine={false} axisLine={false} />
            <RechartsTooltip cursor={{ fill: '#f8fafc' }} contentStyle={{ borderRadius: '8px' }} />
            <Legend />
            <Bar yAxisId="left" dataKey="totalRevenue" name="Revenue ($)" fill="#6366f1" radius={[4, 4, 0, 0]} />
            <Bar yAxisId="right" dataKey="totalQuantity" name="Quantity Sold" fill="#cbd5e1" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <ReportTable 
        headers={["Product Code", "Product Name", "Quantity Sold", "Revenue"]}
        rows={data.map(d => [
          d.productCode,
          d.productName,
          d.totalQuantity,
          `$${(d.totalRevenue || 0).toLocaleString()}`
        ])}
      />
    </div>
  );
}

function WarehouseReportView({ data }: { data: WarehouseSalesReportDto[] }) {
  if (!data?.length) return <EmptyState />;
  return (
    <ReportTable 
      headers={["Warehouse Code", "Warehouse Name", "Invoices", "Revenue"]}
      rows={data.map(d => [
        d.warehouseCode,
        d.warehouseName,
        d.invoiceCount,
        `$${(d.totalRevenue || 0).toLocaleString()}`
      ])}
    />
  );
}

function SalespersonReportView({ data }: { data: SalespersonReportDto[] }) {
  if (!data?.length) return <EmptyState />;
  return (
    <ReportTable 
      headers={["Salesperson (ID)", "Invoices", "Revenue"]}
      rows={data.map(d => [
        d.salespersonId || "N/A",
        d.invoiceCount,
        `$${(d.totalRevenue || 0).toLocaleString()}`
      ])}
    />
  );
}

function ProfitabilityReportView({ data }: { data: ProfitabilityReportDto[] }) {
  if (!data?.length) return <EmptyState />;
  return (
    <ReportTable 
      headers={["Product", "Quantity", "Total Cost", "Total Revenue", "Gross Profit", "Margin"]}
      rows={data.map(d => {
        const margin = d.totalRevenue > 0 ? (d.grossProfit / d.totalRevenue) * 100 : 0;
        return [
          d.productName || d.productCode,
          d.totalQuantity,
          `$${(d.totalCost || 0).toLocaleString()}`,
          `$${(d.totalRevenue || 0).toLocaleString()}`,
          <span key="gp" className={(d.grossProfit || 0) >= 0 ? "text-emerald-600 font-medium" : "text-red-600 font-medium"}>
            ${(d.grossProfit || 0).toLocaleString()}
          </span>,
          <span key="margin" className={margin >= 0 ? "text-emerald-600" : "text-red-600"}>
            {margin.toFixed(1)}%
          </span>
        ];
      })}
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
