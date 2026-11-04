"use client";

import React from "react";
import type { Column } from "@/components/ui/DataTable";
import WarrantyListPage from "@/components/forms/warranty-management/WarrantyListPage";
import {
  WarrantyStatusBadge,
  formatWarrantyCurrency,
  formatWarrantyStatus,
} from "@/components/forms/warranty-management/WarrantyFormLayout";
import {
  deleteWarrantyClaim,
  fetchWarrantyClaims,
} from "@/services/warranty-management/warranty-management-service";
import type { WarrantyClaimRecord } from "@/types/warranty-management/warranty-management";

const columns: Column<WarrantyClaimRecord>[] = [
  {
    header: "Claim No & Date",
    key: "claimNumber",
    render: (record) => (
      <div>
        <div className="font-mono text-xs font-bold text-accent-blue">
          {record.claimNumber}
        </div>
        <div className="text-[11px] text-slate-400">{record.claimDate}</div>
      </div>
    ),
  },
  {
    header: "Serial & Product",
    key: "serialNumber",
    className: "min-w-[200px]",
    render: (record) => (
      <div>
        <div className="font-mono text-xs font-bold text-slate-900">
          {record.serialNumber}
        </div>
        <div className="text-xs font-medium text-slate-600">
          {record.productName}
        </div>
      </div>
    ),
  },
  {
    header: "Customer",
    key: "customerName",
    render: (record) => (
      <div className="text-xs">
        <div className="font-semibold text-slate-800">
          {record.customerName}
        </div>
        <div className="text-slate-400">{record.salesInvoiceNo || "—"}</div>
      </div>
    ),
  },
  {
    header: "Entitlement & Buffer",
    key: "eligibilityStatus",
    render: (record) => (
      <div className="space-y-1">
        <WarrantyStatusBadge status={record.eligibilityStatus} />
        <div className="text-[11px] text-slate-400">
          Deadline: {record.finalClaimDeadline}
        </div>
      </div>
    ),
  },
  {
    header: "Resolution & Advance Status",
    key: "resolutionType",
    render: (record) => (
      <div className="text-xs">
        <div className="font-semibold text-slate-800">
          {formatWarrantyStatus(record.resolutionType)}
        </div>
        {record.isAdvanceReplacement && (
          <div className="mt-0.5">
            <WarrantyStatusBadge status={record.defectiveReturnStatus} />
          </div>
        )}
      </div>
    ),
  },
  {
    header: "Net GL Expense",
    key: "netWarrantyExpense",
    render: (record) => (
      <div className="text-xs">
        <div className="font-bold text-slate-900">
          {formatWarrantyCurrency(record.netWarrantyExpense)}
        </div>
        <div className="text-[11px] text-slate-400">
          {record.debitAccountLabel}
        </div>
      </div>
    ),
  },
  {
    header: "Lifecycle Stage",
    key: "status",
    render: (record) => <WarrantyStatusBadge status={record.status} />,
  },
];

export default function WarrantyClaimsPage() {
  return (
    <WarrantyListPage
      title="Warranty Claims & Generic Lifecycle Workbench"
      description="Manage customer warranty claims, verify Buffer Warranty Days eligibility, authorize Advance Replacements, and track Finance GL expenses."
      basePath="/warranty-management/claims"
      columns={columns}
      fetchRecords={fetchWarrantyClaims}
      deleteRecord={deleteWarrantyClaim}
      deleteMessage={(record) =>
        `Delete warranty claim "${record.claimNumber}" (${record.serialNumber})?`
      }
      allowEdit
      createLabel="New Warranty Claim"
      searchPlaceholder="Search claim no, serial number, product, customer, or resolution..."
      filterLabels={["Status"]}
      emptyMessage="No warranty claims logged yet."
    />
  );
}
