import React from "react";
import SalesReportDashboard from "@/components/sales/reports/SalesReportDashboard";

export const metadata = {
  title: "Sales Reports | ERP",
  description: "View and analyze sales data",
};

export default function SalesReportsPage() {
  return (
    <div className="flex flex-col h-full bg-slate-50">
      <div className="px-6 py-4 border-b border-slate-200 bg-white">
        <h1 className="text-2xl font-semibold text-slate-800">Sales Reports</h1>
        <p className="text-sm text-slate-500 mt-1">Analyze sales performance and profitability</p>
      </div>
      
      <div className="flex-1 p-6 overflow-auto">
        <SalesReportDashboard />
      </div>
    </div>
  );
}
