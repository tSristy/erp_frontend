"use client";

import type { Column } from "@/components/ui/DataTable";
import { Badge } from "@/components/ui/Badge";
import { EntityListPage } from "../_components/EntityListPage";
import { locationRecords, type LocationRecord } from "../_data/entities";

const columns: Column<LocationRecord>[] = [
  {
    header: "Code",
    key: "code",
    render: (location) => (
      <span className="font-mono text-[13px] text-slate-500">{location.code}</span>
    ),
  },
  {
    header: "Location",
    key: "name",
    render: (location) => (
      <div className="flex flex-col">
        <span className="font-semibold leading-tight text-slate-900">
          {location.name}
        </span>
        <span className="text-[11px] text-slate-500">{location.type}</span>
      </div>
    ),
  },
  {
    header: "Parent",
    key: "parent",
    render: (location) => (
      <span className="text-slate-500">{location.parent || "Root location"}</span>
    ),
  },
  {
    header: "Etc",
    key: "sequenceNo",
    render: (location) => (
      <span className="text-slate-500">Seq {location.sequenceNo} • Cap {location.currentCapacity}</span>
    ),
  },
  {
    header: "Status",
    key: "active",
    render: (location) => (
      <Badge variant={location.active ? "success" : "neutral"}>
        {location.active ? "Active" : "Inactive"}
      </Badge>
    ),
  },
];

export default function OrganizationLocationPage() {
  return (
    <EntityListPage
      title="Location Management"
      subtitle="Storage hierarchy records with manage routes for create, edit, and view"
      addLabel="Add Location"
      routeBase="/organizations/location"
      searchPlaceholder="Search by code, name, type, or parent..."
      data={locationRecords}
      columns={columns}
      matchesSearch={(location, query) =>
        [
          location.code,
          location.name,
          location.type,
          location.parent,
          location.remarks,
        ].some((value) => value.toLowerCase().includes(query))
      }
    />
  );
}
