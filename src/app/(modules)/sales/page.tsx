"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, FileText, PackageCheck, ReceiptText, ShoppingCart } from "lucide-react";


export default function SalesDashboardPage() {
  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Sales Dashboard</h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage sales quotation, order, delivery, and invoice workflows.
        </p>
      </div>
    </div>
  );
}
