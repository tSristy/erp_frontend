"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { TrendingDown } from "lucide-react";
import SearchableSelect from "@/components/ui/SearchableSelect";
import {
  calculateAssetPeriodicDepreciation,
  fetchDepreciationEntries,
  fetchFixedAssets,
  saveDepreciationEntry,
  type DepreciationFrequency,
} from "@/services/asset-management/asset-management-service";
import type { AssetDepreciationEntryRecord, FixedAssetRecord } from "@/types/asset-management/asset-management";
import AssetFormLayout, {
  AssetField,
  AssetFormSection,
  AssetStatusBadge,
  AssetSummary,
  assetFieldGridClassName,
  assetInputClassName,
  formatAssetCurrency,
  formatAssetStatus,
} from "./AssetFormLayout";

type Props = { mode: "create" | "view"; id?: string };
type FormData = {
  entryNumber: string;
  assetId: string;
  frequency: DepreciationFrequency;
  periodDate: string;
  depreciationAmount: number;
  remarks: string;
};

const listPath = "/asset-management/depreciation";

export default function AssetDepreciationForm({ mode, id }: Props) {
  const router = useRouter();
  const isView = mode === "view";
  const [assets, setAssets] = useState<FixedAssetRecord[]>([]);
  const [record, setRecord] = useState<AssetDepreciationEntryRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const saveLock = useRef(false);
  const [formData, setFormData] = useState<FormData>({
    entryNumber: "", assetId: "", frequency: "MONTHLY", periodDate: "", depreciationAmount: 0, remarks: "",
  });

  useEffect(() => {
    let cancelled = false;
    async function loadForm() {
      try {
        if (isView) {
          if (!id) throw new Error("A depreciation entry ID is required.");
          const entries = await fetchDepreciationEntries();
          if (cancelled) return;
          const savedEntry = entries.find((entry) => String(entry.id) === id);
          if (!savedEntry) throw new Error("This depreciation entry could not be found. Return to the list and refresh the records.");
          setRecord(savedEntry);
          setFormData({
            entryNumber: savedEntry.entryNumber || "",
            assetId: String(savedEntry.assetId),
            frequency: "MONTHLY",
            periodDate: savedEntry.periodDate?.slice(0, 10) || "",
            depreciationAmount: Number(savedEntry.depreciationAmount || 0),
            remarks: savedEntry.remarks || "",
          });
        } else {
          const allAssets = await fetchFixedAssets();
          if (cancelled) return;
          setAssets(allAssets.filter((asset) => asset.status === "ACTIVE"));
          setFormData({ entryNumber: "", assetId: "", frequency: "MONTHLY", periodDate: new Date().toISOString().slice(0, 10), depreciationAmount: 0, remarks: "" });
        }
      } catch (error) {
        if (!cancelled) setLoadError(error instanceof Error ? error.message : "Unable to load depreciation details. Please try again.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void loadForm();
    return () => { cancelled = true; };
  }, [id, isView]);

  const selectedAsset = assets.find((asset) => String(asset.id) === formData.assetId);
  const disabled = isView || saving || loading;

  const selectAsset = (assetId: string, frequency: DepreciationFrequency = formData.frequency) => {
    if (disabled) return;
    // SearchableSelect can emit the selected value again on blur. Keep manual amounts.
    if (assetId === formData.assetId && frequency === formData.frequency) return;
    const asset = assets.find((item) => String(item.id) === assetId);
    setFormData((previous) => ({
      ...previous,
      assetId: asset ? String(asset.id) : "",
      frequency,
      depreciationAmount: asset ? calculateAssetPeriodicDepreciation(asset, frequency) : 0,
    }));
  };

  const handleSave = async () => {
    if (isView || loading || loadError || saveLock.current) return;
    if (!selectedAsset) { setErrorMessage("Select an active asset from the list."); return; }
    const amount = Number(formData.depreciationAmount);
    if (!Number.isFinite(amount) || amount <= 0) { setErrorMessage("Enter a depreciation amount greater than zero."); return; }
    if (!formData.periodDate) { setErrorMessage("Choose the period date."); return; }
    saveLock.current = true;
    setSaving(true);
    setErrorMessage("");
    try {
      // Frequency controls the suggestion only; the existing single-entry API does not store it.
      await saveDepreciationEntry({
        entryNumber: formData.entryNumber,
        assetId: Number(formData.assetId),
        periodDate: formData.periodDate,
        depreciationAmount: amount,
        status: "POSTED",
        remarks: formData.remarks,
      });
      router.push(listPath);
      router.refresh();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Unable to post depreciation. Please try again.");
      saveLock.current = false;
      setSaving(false);
    }
  };

  const summary = isView && record ? (
    <AssetSummary title="Entry summary" rows={[
      { label: "Status", value: <AssetStatusBadge status={record.status} /> },
      { label: "Period date", value: record.periodDate?.slice(0, 10) || "—" },
      { label: "Depreciation", value: formatAssetCurrency(record.depreciationAmount) },
      { label: "Accumulated after", value: formatAssetCurrency(record.accumulatedDepreciationAfter) },
      { label: "Book value after", value: formatAssetCurrency(record.bookValueAfter) },
    ]}>
      <p className="mt-5 border-t border-slate-100 pt-4 text-xs leading-relaxed text-slate-500">Values recorded with this entry.</p>
    </AssetSummary>
  ) : (
    <AssetSummary title="Asset summary" rows={selectedAsset ? [
      { label: "Asset code", value: selectedAsset.assetCode || `#${selectedAsset.id}` },
      { label: "Purchase cost", value: formatAssetCurrency(selectedAsset.purchaseCost) },
      { label: "Current book value", value: formatAssetCurrency(selectedAsset.currentBookValue ?? selectedAsset.purchaseCost) },
      { label: "Salvage value", value: formatAssetCurrency(selectedAsset.salvageValue) },
      { label: "Method", value: formatAssetStatus(selectedAsset.depreciationMethod) },
      { label: "Useful life", value: `${selectedAsset.usefulLifeYears} years` },
      { label: "Suggested amount", value: formatAssetCurrency(calculateAssetPeriodicDepreciation(selectedAsset, formData.frequency)) },
    ] : undefined}>
      {!selectedAsset && <p className="text-sm leading-relaxed text-slate-500">Select an asset to review its value and depreciation settings.</p>}
      {selectedAsset && <div className="mt-5 rounded-xl bg-blue-50 p-4"><p className="text-xs text-slate-500">Amount to post</p><p className="mt-1 text-xl font-bold text-accent-blue">{formatAssetCurrency(formData.depreciationAmount)}</p></div>}
    </AssetSummary>
  );

  return (
    <AssetFormLayout
      title={isView ? "View Depreciation" : "New Depreciation"}
      subtitle={isView ? "Review the recorded asset depreciation and balances." : "Prepare and review a depreciation entry for one active asset."}
      icon={TrendingDown}
      backHref={listPath}
      mode={mode}
      loading={loading}
      loadingLabel="Loading depreciation details..."
      saving={saving}
      savingLabel="Posting..."
      submitLabel="Post Depreciation"
      submitDisabled={Boolean(loadError) || assets.length === 0}
      errorMessage={loadError || errorMessage}
      onSubmit={isView ? undefined : handleSave}
      aside={!loadError ? summary : undefined}
    >
      {!loadError && (!isView || record) && <>
        <AssetFormSection title="Entry details" description="Choose the asset and the date for this entry.">
          <div className={assetFieldGridClassName}>
            <AssetField htmlFor="depreciation-entry-number" label="Entry Number" hint={!isView ? "Generated automatically when left blank." : undefined}>
              <input id="depreciation-entry-number" value={formData.entryNumber} onChange={(event) => setFormData((previous) => ({ ...previous, entryNumber: event.target.value }))} className={assetInputClassName} placeholder="Auto-generated" disabled={disabled} />
            </AssetField>
            <AssetField htmlFor="depreciation-period-date" label="Period Date" required>
              <input id="depreciation-period-date" type="date" required value={formData.periodDate} onChange={(event) => setFormData((previous) => ({ ...previous, periodDate: event.target.value }))} className={assetInputClassName} disabled={disabled} />
            </AssetField>
            <AssetField htmlFor="depreciation-asset" label="Fixed Asset" required className="md:col-span-2">
              {isView ? <input id="depreciation-asset" value={[record?.assetCode, record?.assetName || `Asset #${record?.assetId}`].filter(Boolean).join(" — ")} disabled className={assetInputClassName} /> : <SearchableSelect id="depreciation-asset" required value={formData.assetId} onChange={(event) => selectAsset(event.target.value)} disabled={disabled} className={assetInputClassName} placeholder="Search active assets..." options={assets.map((asset) => ({ value: asset.id, label: `${asset.assetCode} — ${asset.name}`, meta: `Book value: ${formatAssetCurrency(asset.currentBookValue ?? asset.purchaseCost)}` }))} />}
            </AssetField>
          </div>
          {!isView && assets.length === 0 && <p className="mt-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-800">No active assets are available for depreciation.</p>}
        </AssetFormSection>
        <AssetFormSection title="Depreciation amount" description={isView ? "Amount recorded for the selected period." : "Frequency calculates a suggested amount. Review the amount before posting."}>
          <div className={assetFieldGridClassName}>
            {!isView && <AssetField htmlFor="depreciation-frequency" label="Calculation Frequency" hint="Changing the asset or frequency replaces the suggested amount.">
              <select id="depreciation-frequency" value={formData.frequency} onChange={(event) => selectAsset(formData.assetId, event.target.value as DepreciationFrequency)} disabled={disabled} className={assetInputClassName}><option value="MONTHLY">Monthly</option><option value="YEARLY">Yearly</option><option value="DAILY">Daily</option></select>
            </AssetField>}
            <AssetField htmlFor="depreciation-amount" label="Depreciation Amount (৳)" required>
              <input id="depreciation-amount" type="number" min="0.01" step="0.01" required value={formData.depreciationAmount} onChange={(event) => setFormData((previous) => ({ ...previous, depreciationAmount: Number(event.target.value) }))} disabled={disabled} className={assetInputClassName} />
            </AssetField>
            <AssetField htmlFor="depreciation-remarks" label="Remarks" className="md:col-span-2">
              <textarea id="depreciation-remarks" rows={3} value={formData.remarks} onChange={(event) => setFormData((previous) => ({ ...previous, remarks: event.target.value }))} disabled={disabled} className={assetInputClassName} placeholder="Add a reference or note for this entry..." />
            </AssetField>
          </div>
        </AssetFormSection>
      </>}
    </AssetFormLayout>
  );
}
