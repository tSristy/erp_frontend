"use client";

import AssetListPage from "@/components/forms/asset-management/AssetListPage";
import { AssetStatusBadge } from "@/components/forms/asset-management/AssetFormLayout";
import type { Column } from "@/components/ui/DataTable";
import { deleteAssetTransfer, fetchAssetTransfers } from "@/services/asset-management/asset-management-service";
import type { AssetTransferRecord } from "@/types/asset-management/asset-management";

const columns: Column<AssetTransferRecord>[] = [
  { header: "Transfer no.", key: "transferNumber", render: (record) => <span className="font-mono text-xs font-bold text-slate-700">{record.transferNumber || "—"}</span> },
  { header: "Transfer date", key: "transferDate" },
  {
    header: "Asset",
    key: "assetName",
    render: (record) => <div><div className="font-semibold text-slate-900">{record.assetName || `Asset #${record.assetId}`}</div>{record.assetCode && <div className="mt-1 font-mono text-xs text-accent-blue">{record.assetCode}</div>}</div>,
  },
  {
    header: "From",
    key: "fromEmployeeName",
    render: (record) => <div><div className="font-semibold text-slate-700">{record.fromEmployeeName || "Unassigned"}</div><div className="mt-1 text-xs text-slate-400">{[record.fromDepartmentName, record.fromLocation].filter(Boolean).join(" · ") || "—"}</div></div>,
  },
  {
    header: "To",
    key: "toEmployeeName",
    render: (record) => <div><div className="font-semibold text-slate-700">{record.toEmployeeName || "Unassigned"}</div><div className="mt-1 text-xs text-slate-400">{[record.toDepartmentName, record.toLocation].filter(Boolean).join(" · ") || "—"}</div></div>,
  },
  { header: "Reason", key: "reason", render: (record) => <span className="block max-w-xs whitespace-normal text-xs text-slate-500">{record.reason || "—"}</span> },
  { header: "Status", key: "status", render: (record) => <AssetStatusBadge status={record.status} /> },
];

export default function AssetTransfersPage() {
  return (
    <AssetListPage
      title="Asset Allocation & Transfers"
      description="Track custodian handovers, department reassignments, and location transfers."
      basePath="/asset-management/transfers"
      columns={columns}
      fetchRecords={fetchAssetTransfers}
      deleteRecord={deleteAssetTransfer}
      deleteMessage={(record) => `Delete asset transfer ${record.transferNumber || `#${record.id}`}?`}
      allowEdit={false}
      createLabel="New transfer"
      searchPlaceholder="Search transfers, assets, employees, or locations..."
      filterLabels={["Status"]}
      emptyMessage="No asset transfers recorded yet. Create a transfer to record a handover."
    />
  );
}
