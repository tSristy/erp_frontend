"use client";

import React from "react";
import type { Column } from "@/components/ui/DataTable";
import AssetListPage from "@/components/forms/asset-management/AssetListPage";
import { AssetStatusBadge, formatAssetCurrency } from "@/components/forms/asset-management/AssetFormLayout";
import { deleteFixedAsset, fetchFixedAssets } from "@/services/asset-management/asset-management-service";
import type { FixedAssetRecord } from "@/types/asset-management/asset-management";

const columns: Column<FixedAssetRecord>[] = [
  { header: "Asset Code", key: "assetCode", render: (record) => <span className="font-mono text-xs font-semibold text-slate-600">{record.assetCode}</span> },
  { header: "Asset Name & Serial", key: "name", className: "min-w-[200px]", render: (record) => <div><div className="font-semibold text-slate-900">{record.name}</div>{record.serialNumber && <p className="mt-1 text-xs text-slate-500">SN: {record.serialNumber}</p>}</div> },
  { header: "Source (PO / GRN)", key: "goodsReceiptNo", className: "min-w-[160px]", render: (record) => record.goodsReceiptNo || record.purchaseOrderNo || record.vendorName ? <div className="space-y-1 text-xs">{record.goodsReceiptNo && <p className="font-mono font-semibold text-indigo-700">{record.goodsReceiptNo}</p>}{record.purchaseOrderNo && <p className="font-semibold text-slate-500">{record.purchaseOrderNo}</p>}{record.vendorName && <p className="text-slate-400">{record.vendorName}</p>}</div> : <span className="text-xs text-slate-400">Direct Entry</span> },
  { header: "Category", key: "categoryName", render: (record) => <span className="text-xs text-slate-600">{record.categoryName || "Uncategorized"}</span> },
  { header: "Custodian / Location", key: "assignedEmployeeName", className: "min-w-[180px]", render: (record) => <div><p className="text-xs font-medium text-slate-700">{record.assignedEmployeeName || "Unassigned"}</p>{record.locationName && <p className="mt-1 text-xs text-slate-500">{record.locationName}</p>}</div> },
  { header: "Purchase Cost", key: "purchaseCost", render: (record) => <span className="whitespace-nowrap text-xs font-semibold text-slate-700">{formatAssetCurrency(record.purchaseCost)}</span> },
  { header: "Accum. Dep.", key: "accumulatedDepreciation", render: (record) => <span className="whitespace-nowrap text-xs font-semibold text-amber-700">{formatAssetCurrency(record.accumulatedDepreciation)}</span> },
  { header: "Net Book Value", key: "currentBookValue", render: (record) => <span className="whitespace-nowrap text-xs font-bold text-emerald-700">{formatAssetCurrency(record.currentBookValue)}</span> },
  { header: "Status", key: "status", render: (record) => <AssetStatusBadge status={record.status} /> },
];

export default function FixedAssetsRegisterPage() {
  return <AssetListPage title="Fixed Assets" description="Register assets, maintain depreciation details, and track ownership and location." basePath="/asset-management/assets" columns={columns} fetchRecords={fetchFixedAssets} deleteRecord={deleteFixedAsset} deleteMessage={(record) => 'Delete fixed asset "' + record.name + '"?'} allowEdit createLabel="Register Asset" searchPlaceholder="Search asset code, name, serial, category, or custodian..." filterLabels={["Status", "Category"]} emptyMessage="No fixed assets found. Register an asset to get started." />;
}
