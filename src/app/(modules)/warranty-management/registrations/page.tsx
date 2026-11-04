"use client";

import React from "react";
import type { Column } from "@/components/ui/DataTable";
import WarrantyListPage from "@/components/forms/warranty-management/WarrantyListPage";
import { WarrantyStatusBadge } from "@/components/forms/warranty-management/WarrantyFormLayout";
import {
  calculateWarrantyDeadlines,
  deleteWarrantyRegistration,
  fetchWarrantyRegistrations,
} from "@/services/warranty-management/warranty-management-service";
import type { WarrantyRegistrationRecord } from "@/types/warranty-management/warranty-management";

const columns: Column<WarrantyRegistrationRecord>[] = [
  {
    header: "Registration No",
    key: "registrationNumber",
    render: (record) => (
      <span className="font-mono text-xs font-semibold text-accent-blue">
        {record.registrationNumber}
      </span>
    ),
  },
  {
    header: "Serial / Batch No",
    key: "serialNumber",
    render: (record) => (
      <div>
        <div className="font-mono text-xs font-bold text-slate-900">
          {record.serialNumber}
        </div>
        {record.batchNumber && (
          <div className="text-[11px] text-slate-400">
            Batch: {record.batchNumber}
          </div>
        )}
      </div>
    ),
  },
  {
    header: "Product & Policy",
    key: "productName",
    className: "min-w-[200px]",
    render: (record) => (
      <div>
        <div className="font-semibold text-slate-900">{record.productName}</div>
        <div className="text-xs text-slate-500">
          {record.durationMonths}M + {record.bufferDays}D Buffer
        </div>
      </div>
    ),
  },
  {
    header: "Customer & Invoice",
    key: "customerName",
    render: (record) => (
      <div className="text-xs">
        <div className="font-semibold text-slate-800">
          {record.customerName}
        </div>
        <div className="text-slate-500">{record.salesInvoiceNo || "—"}</div>
      </div>
    ),
  },
  {
    header: "Start Date",
    key: "startDate",
    render: (record) => <span className="text-xs">{record.startDate}</span>,
  },
  {
    header: "Standard Expiry",
    key: "standardExpiryDate",
    render: (record) => (
      <span className="font-mono text-xs font-semibold text-slate-700">
        {record.standardExpiryDate}
      </span>
    ),
  },
  {
    header: "Final Claim Deadline (+Buffer)",
    key: "finalClaimDeadline",
    render: (record) => (
      <span className="font-mono text-xs font-bold text-emerald-700">
        {record.finalClaimDeadline}
      </span>
    ),
  },
  {
    header: "Current Entitlement",
    key: "status",
    render: (record) => {
      const calc = calculateWarrantyDeadlines({
        startDate: record.startDate,
        durationMonths: record.durationMonths,
        bufferDays: record.bufferDays,
      });
      return (
        <div className="flex flex-col gap-1">
          <WarrantyStatusBadge status={record.status} />
          <WarrantyStatusBadge status={calc.eligibilityStatus} />
        </div>
      );
    },
  },
];

export default function WarrantyRegistrationsPage() {
  return (
    <WarrantyListPage
      title="Product Warranty Registrations"
      description="Track registered product serial numbers, Standard Warranty Expiry, and Buffer Warranty Days deadlines."
      basePath="/warranty-management/registrations"
      columns={columns}
      fetchRecords={fetchWarrantyRegistrations}
      deleteRecord={deleteWarrantyRegistration}
      deleteMessage={(record) =>
        `Delete warranty registration "${record.registrationNumber}" (${record.serialNumber})?`
      }
      allowEdit
      createLabel="Register Product"
      searchPlaceholder="Search serial number, registration no, product, customer, or invoice..."
      filterLabels={["Status"]}
      emptyMessage="No product warranties registered yet."
    />
  );
}
