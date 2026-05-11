"use client";

import type { Column } from "@/components/ui/DataTable";
import { Badge } from "@/components/ui/Badge";
import { EntityListPage } from "../_components/EntityListPage";
import { warehouseRecords, type WarehouseRecord } from "../_data/entities";

const columns: Column<WarehouseRecord>[] = [
  {
    header: "Code",
    key: "code",
    render: (warehouse) => (
      <span className="font-mono text-[13px] text-slate-500">{warehouse.code}</span>
    ),
  },
  {
    header: "Warehouse",
    key: "name",
    render: (warehouse) => (
      <div className="flex flex-col">
        <span className="font-semibold leading-tight text-slate-900">
          {warehouse.name}
        </span>
        <span className="text-[11px] text-slate-500">{warehouse.branch}</span>
      </div>
    ),
  },
  {
    header: "Display Order",
    key: "displayOrder",
    className: "text-slate-500",
  },
  {
    header: "Type",
    key: "type",
    render: (warehouse) => (
      <span className="text-slate-500">
        {warehouse.type} • {warehouse.warehouseCategory}
      </span>
    ),
  },
  {
    header: "Status",
    key: "active",
    render: (warehouse) => (
      <Badge variant={warehouse.active ? "success" : "neutral"}>
        {warehouse.active ? "Active" : "Inactive"}
      </Badge>
    ),
  },
];

export default function OrganizationWarehousePage() {
  return (
    <EntityListPage
      title="Warehouse Management"
      subtitle="Warehouse records with display order and manage routes"
      addLabel="Add Warehouse"
      routeBase="/organizations/warehouse"
      searchPlaceholder="Search by code, name, branch, or type..."
      data={warehouseRecords}
      columns={columns}
      matchesSearch={(warehouse, query) =>
        [
          warehouse.code,
          warehouse.name,
          warehouse.branch,
          warehouse.type,
          warehouse.warehouseCategory,
        ].some((value) => value.toLowerCase().includes(query))
      }
    />
  );
}
