"use client";

import type { Column } from "@/components/ui/DataTable";
import { Badge } from "@/components/ui/Badge";
import { EntityListPage } from "../_components/EntityListPage";
import { branchRecords, type BranchRecord } from "../_data/entities";

const columns: Column<BranchRecord>[] = [
  {
    header: "Code",
    key: "code",
    render: (branch) => (
      <span className="font-mono text-[13px] text-slate-500">{branch.code}</span>
    ),
  },
  {
    header: "Branch Details",
    key: "name",
    render: (branch) => (
      <div className="flex flex-col">
        <span className="font-semibold leading-tight text-slate-900">
          {branch.name}
        </span>
        <span className="text-[11px] text-slate-500">{branch.email}</span>
      </div>
    ),
  },
  {
    header: "Company",
    key: "company",
    className: "text-slate-500",
  },
  {
    header: "Contact",
    key: "phone",
    className: "text-slate-500",
  },
  {
    header: "Address",
    key: "address",
    render: (branch) => (
      <span className="text-slate-500">{branch.city}, {branch.address}</span>
    ),
  },
  {
    header: "Status",
    key: "active",
    render: (branch) => (
      <Badge variant={branch.active ? "success" : "neutral"}>
        {branch.headOffice
          ? branch.active
            ? "Head Office"
            : "Head Office"
          : branch.active
            ? "Active"
            : "Inactive"}
      </Badge>
    ),
  },
];

export default function OrganizationBranchesPage() {
  return (
    <EntityListPage
      title="Branch Management"
      subtitle="Organization branch records with company linkage and manage routes"
      addLabel="Add Branch"
      routeBase="/organizations/branches"
      searchPlaceholder="Search by code, branch, company, or email..."
      data={branchRecords}
      columns={columns}
      matchesSearch={(branch, query) =>
        [
          branch.code,
          branch.name,
          branch.company,
          branch.email,
          branch.phone,
          branch.address,
        ].some((value) => value.toLowerCase().includes(query))
      }
    />
  );
}
