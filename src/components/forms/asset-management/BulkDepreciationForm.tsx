"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Layers, X } from "lucide-react";
import {
  calculateAssetPeriodicDepreciation,
  type DepreciationFrequency,
  fetchDepreciationEntries,
  fetchFixedAssets,
  runBulkDepreciation,
} from "@/services/asset-management/asset-management-service";
import type {
  AssetDepreciationEntryRecord,
  FixedAssetRecord,
} from "@/types/asset-management/asset-management";
import AssetFormLayout, {
  AssetField,
  AssetFormSection,
  AssetSummary,
  assetFieldGridClassName,
  assetInputClassName,
  formatAssetCurrency,
} from "./AssetFormLayout";

const LIST_HREF = "/asset-management/depreciation";

const frequencyLabels: Record<DepreciationFrequency, string> = {
  DAILY: "Daily",
  MONTHLY: "Monthly",
  YEARLY: "Yearly",
};

const methodLabels: Record<FixedAssetRecord["depreciationMethod"], string> = {
  STRAIGHT_LINE: "Straight line",
  DECLINING_BALANCE: "Declining balance",
  NO_DEPRECIATION: "No depreciation",
};

function isValidDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export default function BulkDepreciationForm() {
  const router = useRouter();
  const [assets, setAssets] = useState<FixedAssetRecord[]>([]);
  const [entries, setEntries] = useState<AssetDepreciationEntryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [frequency, setFrequency] = useState<DepreciationFrequency>("MONTHLY");
  const [periodDate, setPeriodDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [remarks, setRemarks] = useState("Bulk Monthly Depreciation Run");
  // A null selection means all eligible assets, including after a period change.
  const [selectedAssetIds, setSelectedAssetIds] = useState<number[] | null>(null);
  const submittingRef = useRef(false);

  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      try {
        const [assetList, entryList] = await Promise.all([
          fetchFixedAssets(),
          fetchDepreciationEntries(),
        ]);
        if (cancelled) return;
        setAssets(assetList.filter((asset) => asset.status === "ACTIVE"));
        setEntries(entryList);
      } catch (error) {
        if (!cancelled) {
          setErrorMessage(error instanceof Error ? error.message : "Unable to load assets and depreciation entries.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadData();
    return () => { cancelled = true; };
  }, []);

  const previewRows = useMemo(() => assets.map((asset) => {
    const amount = calculateAssetPeriodicDepreciation(asset, frequency);
    const alreadyPostedForDate = entries.some((entry) =>
      Number(entry.assetId) === Number(asset.id) &&
      entry.periodDate === periodDate &&
      entry.status === "POSTED",
    );
    const currentBookValue = Number(asset.currentBookValue ?? asset.purchaseCost ?? 0);
    const salvageValue = Number(asset.salvageValue ?? 0);
    const bookValueAfter = Math.max(salvageValue, currentBookValue - amount);
    const eligible = amount > 0 && !alreadyPostedForDate && asset.depreciationMethod !== "NO_DEPRECIATION";
    const reason = alreadyPostedForDate
      ? "Posted for this date"
      : asset.depreciationMethod === "NO_DEPRECIATION"
        ? "No depreciation"
        : amount <= 0
          ? "No depreciation due"
          : "Eligible";

    return { asset, amount, currentBookValue, bookValueAfter, eligible, reason };
  }), [assets, entries, frequency, periodDate]);

  const eligibleRows = useMemo(() => previewRows.filter((row) => row.eligible), [previewRows]);
  const selectedRows = useMemo(() => eligibleRows.filter((row) =>
    selectedAssetIds === null || selectedAssetIds.includes(Number(row.asset.id)),
  ), [eligibleRows, selectedAssetIds]);
  const selectedIds = useMemo(() => new Set(selectedRows.map((row) => Number(row.asset.id))), [selectedRows]);
  const estimatedTotal = useMemo(() => selectedRows.reduce((total, row) => total + row.amount, 0), [selectedRows]);
  const validPeriodDate = isValidDate(periodDate);

  function handleFrequencyChange(nextFrequency: DepreciationFrequency) {
    setFrequency(nextFrequency);
    setRemarks(`Bulk ${frequencyLabels[nextFrequency]} Depreciation Run`);
    setSelectedAssetIds(null);
  }

  function handlePeriodDateChange(nextDate: string) {
    setPeriodDate(nextDate);
    setSelectedAssetIds(null);
  }

  function toggleAsset(assetId: number) {
    if (saving || !eligibleRows.some((row) => Number(row.asset.id) === assetId)) return;
    setSelectedAssetIds((previous) => {
      const current = previous ?? eligibleRows.map((row) => Number(row.asset.id));
      return current.includes(assetId) ? current.filter((id) => id !== assetId) : [...current, assetId];
    });
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current || loading) return;
    if (!validPeriodDate) {
      setErrorMessage("Choose a valid period date before posting depreciation.");
      return;
    }
    if (selectedRows.length === 0) {
      setErrorMessage("Select at least one eligible asset before posting depreciation.");
      return;
    }

    submittingRef.current = true;
    setSaving(true);
    setErrorMessage("");
    try {
      await runBulkDepreciation({
        periodDate,
        frequency,
        remarks,
        items: selectedRows.map((row) => ({
          assetId: Number(row.asset.id),
          depreciationAmount: row.amount,
        })),
      });
      router.push(LIST_HREF);
      router.refresh();
      // Keep the form disabled until navigation finishes to prevent another run.
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Unable to complete the run. Review the depreciation entries before trying again.");
      submittingRef.current = false;
      setSaving(false);
    }
  }

  return (
    <AssetFormLayout
      title="Bulk Depreciation"
      subtitle="Review and post depreciation for multiple active assets."
      backHref={LIST_HREF}
      icon={Layers}
      loading={loading}
      loadingLabel="Loading active assets and depreciation entries..."
      saving={saving}
      submitDisabled={!validPeriodDate || selectedRows.length === 0}
      submitLabel={`Post depreciation${selectedRows.length > 0 ? ` (${selectedRows.length})` : ""}`}
      savingLabel="Posting depreciation..."
      errorMessage={errorMessage}
      onSubmit={handleSubmit}
    >
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="min-w-0 xl:col-span-8">
          <AssetFormSection title="Run details" description="Choose the period and frequency, then review the assets included in this run.">
            <div className={assetFieldGridClassName}>
              <AssetField label="Period date" htmlFor="bulk-period-date" required hint="Entries already posted for this exact date are excluded.">
                <input id="bulk-period-date" type="date" value={periodDate} onChange={(event) => handlePeriodDateChange(event.target.value)} required className={assetInputClassName} />
              </AssetField>
              <AssetField label="Frequency" htmlFor="bulk-frequency" required hint="Changing the date or frequency selects all eligible assets.">
                <select id="bulk-frequency" value={frequency} onChange={(event) => handleFrequencyChange(event.target.value as DepreciationFrequency)} className={assetInputClassName}>
                  <option value="DAILY">Daily</option>
                  <option value="MONTHLY">Monthly</option>
                  <option value="YEARLY">Yearly</option>
                </select>
              </AssetField>
              <AssetField label="Remarks" htmlFor="bulk-remarks" className="md:col-span-2">
                <textarea id="bulk-remarks" value={remarks} onChange={(event) => setRemarks(event.target.value)} rows={3} placeholder="Add a reference or note for this run" className={`${assetInputClassName} resize-y`} />
              </AssetField>
            </div>
          </AssetFormSection>
        </div>
        <div className="min-w-0 xl:col-span-4">
          <AssetSummary title="Run summary" rows={[
            { label: "Period date", value: periodDate || "—" },
            { label: "Frequency", value: frequencyLabels[frequency] },
            { label: "Active assets", value: assets.length },
            { label: "Selected / eligible", value: `${selectedRows.length} / ${eligibleRows.length}` },
          ]}>
            <div className="mt-5 rounded-xl border border-blue-100 bg-blue-50/60 p-4">
              <p className="text-[10px] font-bold uppercase tracking-wider text-accent-blue">Estimated depreciation</p>
              <p className="mt-2 break-words text-2xl font-semibold tabular-nums tracking-tight text-slate-900">{formatAssetCurrency(estimatedTotal)}</p>
              <p className="mt-2 text-xs leading-relaxed text-slate-500">Preview amounts are based on the selected frequency and current asset balances.</p>
            </div>
          </AssetSummary>
        </div>
      </div>

      <AssetFormSection title="Asset selection" description="Review the estimated amounts and choose the eligible assets to include.">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-500"><span className="font-semibold text-slate-900">{selectedRows.length}</span> selected of <span className="font-semibold text-slate-900">{eligibleRows.length}</span> eligible assets</p>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => setSelectedAssetIds(null)} disabled={saving || eligibleRows.length === 0 || selectedRows.length === eligibleRows.length} className="inline-flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-bold text-accent-blue transition-colors hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50"><Check size={14} />Select all eligible</button>
            <button type="button" onClick={() => setSelectedAssetIds([])} disabled={saving || selectedRows.length === 0} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-600 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"><X size={14} />Clear selection</button>
          </div>
        </div>

        {assets.length > 0 && eligibleRows.length === 0 && (
          <p role="status" className="mb-4 rounded-xl border border-amber-100 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-800">No assets are eligible for this date and frequency. Review the reasons below or choose another period.</p>
        )}

        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full min-w-[840px] text-left text-sm">
            <caption className="sr-only">Active assets and estimated depreciation for the selected date and frequency</caption>
            <thead className="border-b border-slate-200 bg-slate-50 text-[10px] font-bold uppercase tracking-wide text-slate-500">
              <tr>
                <th scope="col" className="w-12 px-4 py-4"><span className="sr-only">Select asset</span></th>
                <th scope="col" className="min-w-[200px] px-4 py-4">Asset</th>
                <th scope="col" className="whitespace-nowrap px-4 py-4 text-right">Current book value</th>
                <th scope="col" className="whitespace-nowrap px-4 py-4 text-right">Est. depreciation</th>
                <th scope="col" className="whitespace-nowrap px-4 py-4 text-right">Est. book value after</th>
                <th scope="col" className="px-4 py-4">Eligibility</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {previewRows.length === 0 ? (
                <tr><td colSpan={6} className="px-6 py-16 text-center"><p className="font-medium text-slate-600">No active assets available</p><p className="mt-2 text-xs text-slate-400">Add or activate an asset before running depreciation.</p></td></tr>
              ) : previewRows.map((row) => {
                const checked = selectedIds.has(Number(row.asset.id));
                return (
                  <tr key={row.asset.id} className={!row.eligible ? "bg-slate-50/70" : checked ? "bg-blue-50/30" : "bg-white hover:bg-slate-50/50"}>
                    <td className="px-4 py-4 align-top"><input type="checkbox" checked={checked} disabled={saving || !row.eligible} onChange={() => toggleAsset(Number(row.asset.id))} aria-label={`Include ${row.asset.assetCode} ${row.asset.name}`} aria-describedby={!row.eligible ? `bulk-asset-reason-${row.asset.id}` : undefined} className="mt-1 h-4 w-4 rounded border-slate-300 accent-blue-600 disabled:cursor-not-allowed disabled:opacity-50" /></td>
                    <td className="px-4 py-4"><p className="font-semibold text-slate-900">{row.asset.assetCode || "—"}</p><p className="mt-1 text-xs text-slate-600">{row.asset.name}</p><p className="mt-1 text-[10px] text-slate-400">{methodLabels[row.asset.depreciationMethod]}</p></td>
                    <td className="whitespace-nowrap px-4 py-4 text-right align-top text-xs tabular-nums text-slate-600">{formatAssetCurrency(row.currentBookValue)}</td>
                    <td className="whitespace-nowrap px-4 py-4 text-right align-top text-xs font-semibold tabular-nums text-slate-900">{formatAssetCurrency(row.amount)}</td>
                    <td className="whitespace-nowrap px-4 py-4 text-right align-top text-xs tabular-nums text-slate-600">{formatAssetCurrency(row.bookValueAfter)}</td>
                    <td className="px-4 py-4 align-top"><span id={`bulk-asset-reason-${row.asset.id}`} className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-semibold ${row.eligible ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>{row.reason}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-xs leading-relaxed text-slate-400">Only selected eligible assets are included in this run. Review the estimated total before posting.</p>
      </AssetFormSection>
    </AssetFormLayout>
  );
}
