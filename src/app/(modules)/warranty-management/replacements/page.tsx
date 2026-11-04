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
  deleteWarrantyReplacement,
  fetchWarrantyReplacements,
} from "@/services/warranty-management/warranty-management-service";
import type { WarrantyReplacementRecord } from "@/types/warranty-management/warranty-management";

const columns: Column<WarrantyReplacementRecord>[] = [
  {
    header: "RMA No & Date",
    key: "rmaNumber",
    render: (record) => (
      <div>
        <div className="font-mono text-xs font-bold text-accent-blue">
          {record.rmaNumber}
        </div>
        <div className="text-[11px] text-slate-400">
          {record.transactionDate} · {record.claimNumber}
        </div>
      </div>
    ),
  },
  {
    header: "Product & Customer",
    key: "productName",
    className: "min-w-[200px]",
    render: (record) => (
      <div>
        <div className="font-semibold text-slate-900">{record.productName}</div>
        <div className="text-xs text-slate-500">{record.customerName}</div>
      </div>
    ),
  },
  {
    header: "Serial Lineage (Defective → New)",
    key: "originalSerialNumber",
    render: (record) => (
      <div className="font-mono text-xs">
        <div className="font-semibold text-rose-600">
          Old: {record.originalSerialNumber}
        </div>
        <div className="font-bold text-emerald-700">
          New: {record.replacementSerialNumber || "—"}
        </div>
      </div>
    ),
  },
  {
    header: "Advance Return Status",
    key: "defectiveReturnStatus",
    render: (record) => (
      <div className="space-y-1">
        <WarrantyStatusBadge status={record.defectiveReturnStatus} />
        {record.defectiveReturnDueDate && (
          <div className="text-[11px] text-slate-400">
            Due: {record.defectiveReturnDueDate}
          </div>
        )}
      </div>
    ),
  },
  {
    header: "Quarantine Disposition",
    key: "dispositionAction",
    render: (record) => (
      <div className="text-xs">
        <div className="font-semibold text-slate-700">
          {formatWarrantyStatus(record.dispositionAction)}
        </div>
        <div className="text-[11px] text-slate-400">
          {record.quarantineWarehouseName}
        </div>
      </div>
    ),
  },
  {
    header: "Financial & Salvage Impact",
    key: "netGlExpensePosted",
    render: (record) => (
      <div className="text-xs">
        <div className="font-bold text-slate-900">
          Net Expense: {formatWarrantyCurrency(record.netGlExpensePosted)}
        </div>
        {record.salvageRecoveryValue > 0 && (
          <div className="text-[11px] font-semibold text-emerald-600">
            Salvage: {formatWarrantyCurrency(record.salvageRecoveryValue)}
          </div>
        )}
      </div>
    ),
  },
];

export default function WarrantyReplacementsPage() {
  return (
    <WarrantyListPage
      title="Replacements, Advance Returns & Quarantine Disposition"
      description="Track replacement serial dispatches, reconcile Advance Replacement defective returns into Quarantine, and record salvage or scrap disposition."
      basePath="/warranty-management/replacements"
      columns={columns}
      fetchRecords={fetchWarrantyReplacements}
      deleteRecord={deleteWarrantyReplacement}
      deleteMessage={(record) => `Delete RMA record "${record.rmaNumber}"?`}
      allowEdit
      createLabel="New RMA / Replacement"
      searchPlaceholder="Search RMA no, claim no, defective serial, replacement serial, or customer..."
      filterLabels={["Status"]}
      emptyMessage="No replacement or RMA records found."
    />
  );
}
