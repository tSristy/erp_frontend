"use client";

import AssetListPage from "@/components/forms/asset-management/AssetListPage";
import { AssetStatusBadge, formatAssetCurrency, formatAssetStatus } from "@/components/forms/asset-management/AssetFormLayout";
import type { Column } from "@/components/ui/DataTable";
import { deleteAssetDisposal, fetchAssetDisposals } from "@/services/asset-management/asset-management-service";
import type { AssetDisposalRecord } from "@/types/asset-management/asset-management";

const columns: Column<AssetDisposalRecord>[] = [
  { header: "Disposal no.", key: "disposalNumber", render: (record) => <span className="font-mono text-xs font-bold text-slate-700">{record.disposalNumber || "—"}</span> },
  { header: "Disposal date", key: "disposalDate" },
  {
    header: "Asset",
    key: "assetName",
    render: (record) => <div><div className="font-semibold text-slate-900">{record.assetName || `Asset #${record.assetId}`}</div>{record.assetCode && <div className="mt-1 font-mono text-xs text-accent-blue">{record.assetCode}</div>}</div>,
  },
  { header: "Type", key: "disposalType", render: (record) => <span className="text-xs font-semibold text-slate-600">{formatAssetStatus(record.disposalType)}</span> },
  { header: "Book value", key: "bookValueAtDisposal", render: (record) => record.bookValueAtDisposal == null ? "—" : formatAssetCurrency(record.bookValueAtDisposal) },
  { header: "Sale proceeds", key: "saleAmount", render: (record) => record.saleAmount == null ? "—" : formatAssetCurrency(record.saleAmount) },
  { header: "Gain / (loss)", key: "gainLossAmount", render: (record) => record.gainLossAmount == null ? "—" : <span className={`font-semibold ${Number(record.gainLossAmount) >= 0 ? "text-emerald-700" : "text-rose-600"}`}>{formatAssetCurrency(record.gainLossAmount)}</span> },
  { header: "Status", key: "status", render: (record) => <AssetStatusBadge status={record.status} /> },
];

export default function AssetDisposalsPage() {
  return (
    <AssetListPage
      title="Asset Disposals & Write-Offs"
      description="Retire, sell, or write off fixed assets and review gain or loss on disposal."
      basePath="/asset-management/disposals"
      columns={columns}
      fetchRecords={fetchAssetDisposals}
      deleteRecord={deleteAssetDisposal}
      deleteMessage={(record) => `Delete asset disposal ${record.disposalNumber || `#${record.id}`}?`}
      allowEdit={false}
      createLabel="New disposal"
      searchPlaceholder="Search disposals, assets, buyers, or reasons..."
      filterLabels={["Disposal Type", "Status"]}
      emptyMessage="No asset disposals recorded yet. Create a disposal to record an asset retirement."
    />
  );
}
