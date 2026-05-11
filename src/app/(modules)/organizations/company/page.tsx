"use client";

import type { Column } from "@/components/ui/DataTable";
import { Badge } from "@/components/ui/Badge";
import { EntityListPage } from "../_components/EntityListPage";
import { companyRecords, type CompanyRecord } from "../_data/entities";

const columns: Column<CompanyRecord>[] = [
  {
    header: "Code",
    key: "code",
    render: (company) => (
      <span className="font-mono text-[13px] text-slate-500">{company.code}</span>
    ),
  },
  {
    header: "Company Details",
    key: "name",
    render: (company) => (
      <div className="flex flex-col">
        <span className="font-semibold leading-tight text-slate-900">
          {company.name}
        </span>
        <span className="text-[11px] text-slate-500">{company.email}</span>
      </div>
    ),
  },
  {
    header: "Mobile",
    key: "mobile",
    className: "text-slate-500",
  },
  {
    header: "Address",
    key: "address",
    render: (company) => (
      <span className="text-slate-500">{company.city}, {company.address}</span>
    ),
  },
  {
    header: "Status",
    key: "active",
    render: (company) => (
      <Badge variant={company.active ? "success" : "neutral"}>
        {company.active ? "Active" : "Inactive"}
      </Badge>
    ),
  },
];

export default function OrganizationCompanyPage() {
  return (
    <EntityListPage
      title="Company Management"
      subtitle="Organization company records with create, edit, and view flows"
      addLabel="Add Company"
      routeBase="/organizations/company"
      searchPlaceholder="Search by code, name, email, or mobile..."
      data={companyRecords}
      columns={columns}
      matchesSearch={(company, query) =>
        [
          company.code,
          company.name,
          company.email,
          company.mobile,
          company.address,
        ].some((value) => value.toLowerCase().includes(query))
      }
    />
  );
}
