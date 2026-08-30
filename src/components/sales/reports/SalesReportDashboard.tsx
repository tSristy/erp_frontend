"use client";

import React, { useState, useEffect, useRef } from "react";
import { Calendar, RefreshCw, Download, Filter, Users, Package, Home, UserCheck, DollarSign, BarChart2, Search, ChevronDown } from "lucide-react";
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

const REPORT_TABS = [
  { id: "daily", name: "Daily Sales", icon: Calendar, fetcher: fetchDailySalesReport },
  { id: "customer", name: "By Customer", icon: Users, fetcher: fetchCustomerSalesReport },
  { id: "product", name: "By Product", icon: Package, fetcher: fetchProductSalesReport },
  { id: "warehouse", name: "By Warehouse", icon: Home, fetcher: fetchWarehouseSalesReport },
  { id: "salesperson", name: "By Salesperson", icon: UserCheck, fetcher: fetchSalespersonReport },
  { id: "profitability", name: "Profitability", icon: DollarSign, fetcher: fetchProfitabilityReport },
];

export default function SalesReportDashboard() {
  const [activeTab, setActiveTab] = useState<ReportType>("daily");
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Searchable dropdown state for reports
  const [isReportDropdownOpen, setIsReportDropdownOpen] = useState(false);
  const [reportSearchQuery, setReportSearchQuery] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Data states
  const [dailyData, setDailyData] = useState<DailySalesReportDto[]>([]);
  const [customerData, setCustomerData] = useState<CustomerSalesReportDto[]>([]);
  const [productData, setProductData] = useState<ProductSalesReportDto[]>([]);
  const [warehouseData, setWarehouseData] = useState<WarehouseSalesReportDto[]>([]);
  const [salespersonData, setSalespersonData] = useState<SalespersonReportDto[]>([]);
  const [profitabilityData, setProfitabilityData] = useState<ProfitabilityReportDto[]>([]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsReportDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  const filteredReportTabs = REPORT_TABS.filter(tab =>
    tab.name.toLowerCase().includes(reportSearchQuery.toLowerCase())
  );

  const activeReportObj = REPORT_TABS.find(t => t.id === activeTab) || REPORT_TABS[0];
  const ActiveIcon = activeReportObj.icon;

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mx-auto max-w-7xl">

        {/* Header with Searchable Report Selector Parallel to Title */}
        <div className="mb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">Sales Reports</h1>
            <p className="text-xs font-medium text-slate-500">Real-time revenue, performance, and profitability insights.</p>
          </div>

          {/* Searchable Report Selector Dropdown */}
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setIsReportDropdownOpen(!isReportDropdownOpen)}
              className="flex items-center justify-between gap-3 bg-slate-900 hover:bg-slate-800 border border-slate-200 px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-50 transition-all min-w-[240px]"
            >
              <div className="flex items-center gap-2">
                <ActiveIcon size={18} className="text-slate-200" />
                <span>{activeReportObj.name}</span>
              </div>
              <ChevronDown size={16} className={`text-slate-200 transition-transform ${isReportDropdownOpen ? "rotate-180" : ""}`} />
            </button>

            {isReportDropdownOpen && (
              <div className="absolute right-0 mt-2 w-72 bg-white rounded-2xl shadow-xl border border-slate-100 p-2 z-50">
                <div className="relative mb-2 px-2 pt-2">
                  <Search size={14} className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search reports..."
                    value={reportSearchQuery}
                    onChange={(e) => setReportSearchQuery(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs outline-none focus:border-slate-400 text-slate-800"
                    autoFocus
                  />
                </div>
                <div className="max-h-64 overflow-y-auto flex flex-col gap-1">
                  {filteredReportTabs.length === 0 ? (
                    <div className="py-4 text-center text-xs text-slate-400">No reports found</div>
                  ) : (
                    filteredReportTabs.map(tab => {
                      const Icon = tab.icon;
                      const isSelected = activeTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          onClick={() => {
                            setActiveTab(tab.id as ReportType);
                            setIsReportDropdownOpen(false);
                            setReportSearchQuery("");
                          }}
                          className={`flex items-center gap-2.5 w-full text-left px-3 py-2 rounded-xl text-xs font-semibold transition-all
                            ${isSelected ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}
                          `}
                        >
                          <Icon size={14} className={isSelected ? "text-white" : "text-slate-400"} />
                          {tab.name}
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white p-5 rounded-2xl shadow-sm mb-6 flex flex-wrap items-end gap-4 border border-slate-100">
          <div className="flex-1 min-w-[150px]">
            <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500">Start Date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-slate-400 bg-slate-50/50"
            />
          </div>
          <div className="flex-1 min-w-[150px]">
            <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500">End Date</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-slate-400 bg-slate-50/50"
            />
          </div>
          <button
            onClick={loadData}
            className="rounded-lg bg-slate-900 px-5 py-2 mb-1 text-sm font-semibold uppercase text-white shadow-sm transition-all hover:bg-blue-700 hover:cursor-pointer"
          >
            Generate
          </button>
          <button className="px-5 py-2.5 mb-0.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 font-bold text-sm rounded-xl transition-colors shadow-sm flex items-center gap-2">
            <Download className="h-4 w-4" />
            Export CSV
          </button>
        </div>

        {/* Data Table & Content Area */}
        <div className="flex gap-6">
          <div className="flex-1 min-w-0">
            <div className="py-3 mb-5 border-b border-slate-100 bg-white flex justify-between items-center">
              <h2 className="text-lg font-semibold tracking-tight text-slate-900 gap-2 flex items-center">
                {activeReportObj.name}
              </h2>
            </div>

            {loading ? (
              <div className="flex justify-center items-center h-64 text-slate-400 text-sm font-medium">
                <div className="animate-pulse flex items-center gap-2">
                  <div className="w-4 h-4 border border-slate-100 rounded-2xl bg-white shadow-sm animate-spin"></div>
                  Generating report...
                </div>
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
    </div>
  );
}

// --- Report Views ---

function DailyReportView({ data }: { data: DailySalesReportDto[] }) {
  if (!data?.length) return <EmptyState />;
  
  const totalRev = data.reduce((sum, d) => sum + d.totalRevenue, 0);

  return (
    <div className="flex flex-col gap-6">
      <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 flex gap-12">
        <div>
          <p className="text-sm text-slate-500 font-medium mb-1">Total Revenue</p>
          <p className="text-2xl font-bold text-slate-800">${(totalRev || 0).toLocaleString()}</p>
        </div>
        <div>
          <p className="text-sm text-slate-500 font-medium mb-1">Days with Sales</p>
          <p className="text-2xl font-bold text-slate-800">{data.length}</p>
        </div>
      </div>

      <div className="h-80 w-full bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
            <XAxis dataKey="invoiceDate" tick={{ fill: '#64748b', fontSize: 12 }} tickLine={false} axisLine={false} />
            <YAxis tick={{ fill: '#64748b', fontSize: 12 }} tickLine={false} axisLine={false} tickFormatter={(value) => `$${value}`} />
            <RechartsTooltip 
              contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
              formatter={(value) => [`$${(value || 0).toLocaleString()}`, 'Revenue']}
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
      <div className="h-80 w-full bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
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
      <div className="h-80 w-full bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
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
    <div className="flex flex-col items-center justify-center py-20 bg-slate-50 border border-slate-100 rounded-2xl border-dashed">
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
    <div className="overflow-x-auto rounded-2xl border border-slate-100 bg-white shadow-sm">
      <table className="w-full text-sm text-left">
        <thead className="bg-slate-50 text-slate-600 border-b border-slate-100">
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