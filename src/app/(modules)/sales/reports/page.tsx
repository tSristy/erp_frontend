import React from "react";
import SalesReportDashboard from "@/components/sales/reports/SalesReportDashboard";

export const metadata = {
  title: "Sales Reports | ERP",
  description: "View and analyze sales data",
};

export default function SalesReportsPage() {
  return (
    <SalesReportDashboard />
  );
}
