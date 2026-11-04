"use client";

import React from "react";
import type { Column } from "@/components/ui/DataTable";
import WarrantyListPage from "@/components/forms/warranty-management/WarrantyListPage";
import {
  WarrantyStatusBadge,
  formatWarrantyStatus,
} from "@/components/forms/warranty-management/WarrantyFormLayout";
import {
  deleteWarrantyPolicy,
  fetchWarrantyPolicies,
} from "@/services/warranty-management/warranty-management-service";
import type { WarrantyPolicyRecord } from "@/types/warranty-management/warranty-management";

const columns: Column<WarrantyPolicyRecord>[] = [
  {
    header: "Code",
    key: "code",
    render: (record) => (
      <span className="font-mono text-xs font-semibold text-accent-blue">
        {record.code || "—"}
      </span>
    ),
  },
  {
    header: "Policy Name & Product Scope",
    key: "name",
    className: "min-w-[220px]",
    render: (record) => (
      <div>
        <div className="font-semibold text-slate-900">{record.name}</div>
        <p className="mt-0.5 text-xs text-slate-500">
          {record.productName || "All Products"} · {record.categoryName || "General"}
        </p>
      </div>
    ),
  },
  {
    header: "Type & Coverage",
    key: "warrantyType",
    render: (record) => (
      <div className="text-xs">
        <div className="font-semibold text-slate-800">
          {formatWarrantyStatus(record.warrantyType)}
        </div>
        <div className="text-slate-500">
          {formatWarrantyStatus(record.coverageScope)}
        </div>
      </div>
    ),
  },
  {
    header: "Duration + Buffer",
    key: "durationMonths",
    render: (record) => (
      <div className="whitespace-nowrap text-xs">
        <span className="font-bold text-slate-900">
          {record.durationMonths} Months
        </span>
        <span className="ml-1.5 rounded-md bg-amber-50 px-2 py-0.5 font-semibold text-amber-700">
          +{record.bufferDays}d Buffer
        </span>
      </div>
    ),
  },
  {
    header: "Advance Replacement",
    key: "allowAdvanceReplacement",
    render: (record) => (
      <span className="text-xs font-medium text-slate-700">
        {record.allowAdvanceReplacement
          ? `Allowed (${record.advanceReturnDaysLimit}d Return)`
          : "Standard Return First"}
      </span>
    ),
  },
  {
    header: "Accounting Method",
    key: "accountingMethod",
    render: (record) => (
      <span className="text-xs font-semibold text-slate-600">
        {formatWarrantyStatus(record.accountingMethod)}
      </span>
    ),
  },
  {
    header: "Status",
    key: "active",
    render: (record) => (
      <WarrantyStatusBadge status={record.active ? "ACTIVE" : "VOIDED"} />
    ),
  },
];

export default function WarrantyPoliciesPage() {
  return (
    <WarrantyListPage
      title="Warranty Policies & GL Configuration"
      description="Define standard warranty months, Buffer Warranty Days, Advance Replacement limits, and Finance GL accounts."
      basePath="/warranty-management/policies"
      columns={columns}
      fetchRecords={fetchWarrantyPolicies}
      deleteRecord={deleteWarrantyPolicy}
      deleteMessage={(record) => `Delete warranty policy "${record.name}"?`}
      allowEdit
      createLabel="New Policy"
      searchPlaceholder="Search policy code, name, coverage, or accounting method..."
      filterLabels={["Status"]}
      emptyMessage="No warranty policies found. Create a policy to configure warranty durations, buffer days, and GL accounts."
    />
  );
}
