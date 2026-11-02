"use client";

import Link from "next/link";
import { Layers } from "lucide-react";
import AssetListPage from "@/components/forms/asset-management/AssetListPage";
import { AssetStatusBadge, formatAssetCurrency } from "@/components/forms/asset-management/AssetFormLayout";
import type { Column } from "@/components/ui/DataTable";
import { deleteDepreciationEntry, fetchDepreciationEntries } from "@/services/asset-management/asset-management-service";
import type { AssetDepreciationEntryRecord } from "@/types/asset-management/asset-management";

const columns: Column<AssetDepreciationEntryRecord>[] = [
  { header: "Entry No", key: "entryNumber", render: (entry) => <span className="font-mono text-xs font-bold text-slate-700">{entry.entryNumber || `DEP-${entry.id}`}</span> },
  { header: "Period Date", key: "periodDate", render: (entry) => entry.periodDate?.slice(0, 10) || "—" },
  { header: "Asset", key: "assetName", render: (entry) => <div><div className="font-semibold text-slate-900">{entry.assetName || `Asset #${entry.assetId}`}</div>{entry.assetCode && <div className="mt-1 font-mono text-xs text-accent-blue">{entry.assetCode}</div>}</div> },
  { header: "Depreciation", key: "depreciationAmount", render: (entry) => <span className="font-semibold text-amber-700">{formatAssetCurrency(entry.depreciationAmount)}</span> },
  { header: "Accum. Dep. After", key: "accumulatedDepreciationAfter", render: (entry) => formatAssetCurrency(entry.accumulatedDepreciationAfter) },
  { header: "Book Value After", key: "bookValueAfter", render: (entry) => <span className="font-semibold text-emerald-700">{formatAssetCurrency(entry.bookValueAfter)}</span> },
  { header: "Status", key: "status", render: (entry) => <AssetStatusBadge status={entry.status} /> },
];

export default function AssetDepreciationPage() {
  return (
    <AssetListPage
      title="Asset Depreciation"
      description="Review depreciation entries or prepare a single entry or bulk run."
      basePath="/asset-management/depreciation"
      columns={columns}
      fetchRecords={fetchDepreciationEntries}
      deleteRecord={deleteDepreciationEntry}
      deleteMessage={(entry) => `Delete depreciation entry ${entry.entryNumber || `#${entry.id}`}?`}
      createLabel="New Depreciation"
      searchPlaceholder="Search entry number, asset or remarks..."
      filterLabels={["Status"]}
      emptyMessage="No depreciation entries posted yet. Create an entry or start a bulk run."
      secondaryAction={<Link href="/asset-management/depreciation/bulk" className="inline-flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-bold uppercase text-accent-blue transition-colors hover:bg-blue-100"><Layers size={16} />Bulk Depreciation</Link>}
    />
  );
}
