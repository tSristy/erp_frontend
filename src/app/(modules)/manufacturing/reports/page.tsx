import React from "react";
import ProductionReportDashboard from "@/components/production/reports/ProductionReportDashboard";

export const metadata = {
  title: "Production Reports | ERP",
  description: "View and analyze production data",
};

export default function ProductionReportsPage() {
  return (
    <div className="flex flex-col h-full bg-slate-50">
      <div className="px-6 py-4 border-b border-slate-200 bg-white">
        <h1 className="text-2xl font-semibold text-slate-800">Production Reports</h1>
        <p className="text-sm text-slate-500 mt-1">Analyze manufacturing performance, yields, and BOM usage</p>
      </div>
      
      <div className="flex-1 p-6 overflow-auto">
        <ProductionReportDashboard />
      </div>
    </div>
  );
}
