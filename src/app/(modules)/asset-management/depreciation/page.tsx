"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Layers, Plus, RefreshCw, Save, Trash2, X } from "lucide-react";
import {
  calculateAssetPeriodicDepreciation,
  deleteDepreciationEntry,
  type DepreciationFrequency,
  fetchDepreciationEntries,
  fetchFixedAssets,
  runBulkDepreciation,
  saveDepreciationEntry,
} from "@/services/asset-management/asset-management-service";
import type {
  AssetDepreciationEntryRecord,
  DepreciationEntryStatus,
  FixedAssetRecord,
} from "@/types/asset-management/asset-management";

function formatCurrency(val: number) {
  return `৳${Number(val || 0).toLocaleString("en-BD", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function AssetDepreciationPage() {
  const [entries, setEntries] = useState<AssetDepreciationEntryRecord[]>([]);
  const [assets, setAssets] = useState<FixedAssetRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [bulkSaving, setBulkSaving] = useState(false);

  const [formData, setFormData] = useState({
    entryNumber: "",
    assetId: "" as string | number,
    frequency: "MONTHLY" as DepreciationFrequency,
    periodDate: new Date().toISOString().slice(0, 10),
    depreciationAmount: 0,
    status: "POSTED" as DepreciationEntryStatus,
    remarks: "",
  });

  const [bulkFrequency, setBulkFrequency] = useState<DepreciationFrequency>("MONTHLY");
  const [bulkPeriodDate, setBulkPeriodDate] = useState(() =>
    new Date().toISOString().slice(0, 10),
  );
  const [bulkRemarks, setBulkRemarks] = useState("Bulk Monthly Depreciation Run");
  const [selectedBulkAssetIds, setSelectedBulkAssetIds] = useState<number[]>([]);

  const [reloadKey, setReloadKey] = useState(0);

  const loadData = useCallback(() => {
    setReloadKey((k) => k + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function fetchAll() {
      setLoading(true);
      try {
        const [depList, assetList] = await Promise.all([
          fetchDepreciationEntries(),
          fetchFixedAssets(),
        ]);
        if (cancelled) return;
        setEntries(depList);
        setAssets(assetList.filter((a) => a.status === "ACTIVE"));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void fetchAll();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const handleSelectAsset = (
    assetIdStr: string,
    frequency: DepreciationFrequency = formData.frequency,
  ) => {
    const asset = assets.find((a) => String(a.id) === assetIdStr);
    if (!asset) {
      setFormData((prev) => ({
        ...prev,
        assetId: "",
        frequency,
        depreciationAmount: 0,
      }));
      return;
    }

    setFormData((prev) => ({
      ...prev,
      assetId: asset.id,
      frequency,
      depreciationAmount: calculateAssetPeriodicDepreciation(asset, frequency),
    }));
  };

  const bulkPreviewRows = useMemo(() => {
    return assets.map((asset) => {
      const amount = calculateAssetPeriodicDepreciation(asset, bulkFrequency);
      const alreadyPostedForDate = entries.some(
        (e) =>
          Number(e.assetId) === Number(asset.id) &&
          e.periodDate === bulkPeriodDate &&
          e.status === "POSTED",
      );
      const currentBookVal = Number(asset.currentBookValue ?? asset.purchaseCost ?? 0);
      const salvageVal = Number(asset.salvageValue ?? 0);
      const bookValueAfter = Math.max(salvageVal, currentBookVal - amount);
      const eligible =
        amount > 0 &&
        !alreadyPostedForDate &&
        asset.depreciationMethod !== "NO_DEPRECIATION";

      return {
        asset,
        amount,
        bookValueAfter,
        alreadyPostedForDate,
        eligible,
      };
    });
  }, [assets, bulkFrequency, bulkPeriodDate, entries]);

  const openBulkModal = () => {
    const today = new Date().toISOString().slice(0, 10);
    setBulkFrequency("MONTHLY");
    setBulkPeriodDate(today);
    setBulkRemarks("Bulk Monthly Depreciation Run");
    const eligibleIds = assets
      .filter((asset) => {
        const amt = calculateAssetPeriodicDepreciation(asset, "MONTHLY");
        const alreadyPosted = entries.some(
          (e) =>
            Number(e.assetId) === Number(asset.id) &&
            e.periodDate === today &&
            e.status === "POSTED",
        );
        return amt > 0 && !alreadyPosted;
      })
      .map((a) => Number(a.id));
    setSelectedBulkAssetIds(eligibleIds);
    setShowBulkModal(true);
  };

  const handleBulkFrequencyChange = (nextFreq: DepreciationFrequency) => {
    setBulkFrequency(nextFreq);
    const label =
      nextFreq === "DAILY"
        ? "Bulk Daily Depreciation Run"
        : nextFreq === "YEARLY"
          ? "Bulk Yearly Depreciation Run"
          : "Bulk Monthly Depreciation Run";
    setBulkRemarks(label);
    const eligibleIds = assets
      .filter((asset) => {
        const amt = calculateAssetPeriodicDepreciation(asset, nextFreq);
        const alreadyPosted = entries.some(
          (e) =>
            Number(e.assetId) === Number(asset.id) &&
            e.periodDate === bulkPeriodDate &&
            e.status === "POSTED",
        );
        return amt > 0 && !alreadyPosted;
      })
      .map((a) => Number(a.id));
    setSelectedBulkAssetIds(eligibleIds);
  };

  const handleBulkPeriodDateChange = (nextDate: string) => {
    setBulkPeriodDate(nextDate);
    const eligibleIds = assets
      .filter((asset) => {
        const amt = calculateAssetPeriodicDepreciation(asset, bulkFrequency);
        const alreadyPosted = entries.some(
          (e) =>
            Number(e.assetId) === Number(asset.id) &&
            e.periodDate === nextDate &&
            e.status === "POSTED",
        );
        return amt > 0 && !alreadyPosted;
      })
      .map((a) => Number(a.id));
    setSelectedBulkAssetIds(eligibleIds);
  };

  const toggleBulkAssetSelection = (assetId: number) => {
    setSelectedBulkAssetIds((prev) =>
      prev.includes(assetId)
        ? prev.filter((id) => id !== assetId)
        : [...prev, assetId],
    );
  };

  const selectedBulkRows = useMemo(
    () =>
      bulkPreviewRows.filter(
        (row) => row.eligible && selectedBulkAssetIds.includes(Number(row.asset.id)),
      ),
    [bulkPreviewRows, selectedBulkAssetIds],
  );

  const totalBulkDepreciationAmount = useMemo(
    () => selectedBulkRows.reduce((sum, row) => sum + row.amount, 0),
    [selectedBulkRows],
  );

  const handleRunBulkDepreciation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedBulkRows.length === 0) return;

    setBulkSaving(true);
    try {
      await runBulkDepreciation({
        periodDate: bulkPeriodDate,
        frequency: bulkFrequency,
        remarks: bulkRemarks,
        items: selectedBulkRows.map((row) => ({
          assetId: Number(row.asset.id),
          depreciationAmount: row.amount,
        })),
      });
      setShowBulkModal(false);
      loadData();
    } finally {
      setBulkSaving(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.assetId || Number(formData.depreciationAmount) <= 0) return;
    setSaving(true);
    try {
      await saveDepreciationEntry({
        entryNumber: formData.entryNumber,
        assetId: Number(formData.assetId),
        periodDate: formData.periodDate,
        depreciationAmount: Number(formData.depreciationAmount),
        status: formData.status,
        remarks: formData.remarks,
      });
      setShowModal(false);
      loadData();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Delete this depreciation entry?")) return;
    await deleteDepreciationEntry(id);
    await loadData();
  };

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Asset Depreciation
          </h1>
          <p className="text-xs font-medium text-slate-500">
            Record periodic depreciation entries and update asset net book values.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void loadData()}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-bold uppercase text-slate-600 hover:bg-slate-50"
          >
            <RefreshCw size={14} />
            Refresh
          </button>
          <button
            type="button"
            onClick={openBulkModal}
            className="inline-flex items-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-2 text-xs font-bold uppercase text-indigo-700 shadow-xs hover:bg-indigo-100"
          >
            <Layers size={15} />
            Run Bulk Depreciation (All Active Assets)
          </button>
          <button
            type="button"
            onClick={() => {
              setFormData({
                entryNumber: "",
                assetId: "",
                frequency: "MONTHLY",
                periodDate: new Date().toISOString().slice(0, 10),
                depreciationAmount: 0,
                status: "POSTED",
                remarks: "",
              });
              setShowModal(true);
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-accent-blue px-4 py-2 text-xs font-bold uppercase text-white shadow-sm hover:bg-blue-700"
          >
            <Plus size={15} />
            Post Depreciation
          </button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-6 py-4">Entry No</th>
              <th className="px-6 py-4">Period Date</th>
              <th className="px-6 py-4">Asset</th>
              <th className="px-6 py-4">Depreciation Amount</th>
              <th className="px-6 py-4">Accum. Dep. After</th>
              <th className="px-6 py-4">Book Value After</th>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={8} className="px-6 py-10 text-center text-slate-400">
                  Loading depreciation entries...
                </td>
              </tr>
            ) : entries.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-6 py-10 text-center text-slate-400">
                  No depreciation entries posted yet.
                </td>
              </tr>
            ) : (
              entries.map((entry) => (
                <tr key={entry.id} className="hover:bg-slate-50/70">
                  <td className="px-6 py-4 font-mono text-xs font-bold text-slate-700">
                    {entry.entryNumber}
                  </td>
                  <td className="px-6 py-4 text-xs font-semibold text-slate-600">
                    {entry.periodDate}
                  </td>
                  <td className="px-6 py-4">
                    <div className="font-semibold text-slate-900">
                      {entry.assetName || `Asset #${entry.assetId}`}
                    </div>
                    {entry.assetCode && (
                      <div className="font-mono text-xs text-accent-blue">
                        {entry.assetCode}
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4 text-xs font-bold text-amber-700">
                    {formatCurrency(entry.depreciationAmount)}
                  </td>
                  <td className="px-6 py-4 text-xs font-semibold text-slate-700">
                    {formatCurrency(entry.accumulatedDepreciationAfter)}
                  </td>
                  <td className="px-6 py-4 text-xs font-bold text-emerald-700">
                    {formatCurrency(entry.bookValueAfter)}
                  </td>
                  <td className="px-6 py-4">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        entry.status === "POSTED"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {entry.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button
                      type="button"
                      onClick={() => void handleDelete(entry.id)}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                      title="Delete"
                    >
                      <Trash2 size={15} />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-6 flex items-center justify-between border-b border-slate-100 pb-4">
              <h2 className="text-base font-bold text-slate-900">
                Post Asset Depreciation
              </h2>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                  Fixed Asset *
                </label>
                <select
                  required
                  value={String(formData.assetId || "")}
                  onChange={(e) => handleSelectAsset(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-accent-blue"
                >
                  <option value="">Select Active Asset...</option>
                  {assets.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.assetCode} — {a.name} (Book Value: {formatCurrency(a.currentBookValue)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                    Frequency *
                  </label>
                  <select
                    value={formData.frequency}
                    onChange={(e) => {
                      const nextFreq = e.target.value as DepreciationFrequency;
                      if (formData.assetId) {
                        handleSelectAsset(String(formData.assetId), nextFreq);
                      } else {
                        setFormData({ ...formData, frequency: nextFreq });
                      }
                    }}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-accent-blue"
                  >
                    <option value="MONTHLY">Monthly</option>
                    <option value="YEARLY">Yearly</option>
                    <option value="DAILY">Daily</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                    Period Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.periodDate}
                    onChange={(e) =>
                      setFormData({ ...formData, periodDate: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-accent-blue"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                    Depreciation Amount (৳) *
                  </label>
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    required
                    value={formData.depreciationAmount}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        depreciationAmount: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-accent-blue"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                  Remarks
                </label>
                <input
                  value={formData.remarks}
                  onChange={(e) =>
                    setFormData({ ...formData, remarks: e.target.value })
                  }
                  placeholder="Monthly depreciation run"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-accent-blue"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold uppercase text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  <Save size={14} />
                  {saving ? "Posting..." : "Post Entry"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showBulkModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="flex max-h-[90vh] w-full max-w-4xl flex-col rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Run Bulk Depreciation (All Active Assets)
                </h2>
                <p className="text-xs text-slate-500">
                  Calculate and post periodic depreciation & Finance GL Journal Entries across all eligible active assets.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowBulkModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            <form
              onSubmit={handleRunBulkDepreciation}
              className="flex min-h-0 flex-1 flex-col space-y-4"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                    Run Frequency *
                  </label>
                  <select
                    value={bulkFrequency}
                    onChange={(e) =>
                      handleBulkFrequencyChange(
                        e.target.value as DepreciationFrequency,
                      )
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-accent-blue"
                  >
                    <option value="MONTHLY">Monthly (Default)</option>
                    <option value="YEARLY">Yearly</option>
                    <option value="DAILY">Daily</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                    Period Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={bulkPeriodDate}
                    onChange={(e) => handleBulkPeriodDateChange(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-accent-blue"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                    Remarks
                  </label>
                  <input
                    value={bulkRemarks}
                    onChange={(e) => setBulkRemarks(e.target.value)}
                    placeholder="Bulk Monthly Depreciation Run"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-accent-blue"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-600">
                <span>
                  Selected:{" "}
                  <strong className="text-slate-900">
                    {selectedBulkRows.length}
                  </strong>{" "}
                  of {bulkPreviewRows.filter((r) => r.eligible).length} eligible active asset(s)
                </span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedBulkAssetIds(
                        bulkPreviewRows
                          .filter((r) => r.eligible)
                          .map((r) => Number(r.asset.id)),
                      )
                    }
                    className="font-bold text-indigo-600 hover:underline"
                  >
                    Select All Eligible
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedBulkAssetIds([])}
                    className="font-bold text-slate-500 hover:underline"
                  >
                    Clear Selection
                  </button>
                </div>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 border-b border-slate-200 bg-slate-50 font-bold uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Select</th>
                      <th className="px-4 py-3">Asset</th>
                      <th className="px-4 py-3">Method / Life</th>
                      <th className="px-4 py-3">Current Book Value</th>
                      <th className="px-4 py-3">Period Dep.</th>
                      <th className="px-4 py-3">Book Value After</th>
                      <th className="px-4 py-3">Eligibility</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {bulkPreviewRows.length === 0 ? (
                      <tr>
                        <td
                          colSpan={7}
                          className="px-4 py-8 text-center text-slate-400"
                        >
                          No active fixed assets found.
                        </td>
                      </tr>
                    ) : (
                      bulkPreviewRows.map((row) => {
                        const checked =
                          row.eligible &&
                          selectedBulkAssetIds.includes(Number(row.asset.id));
                        return (
                          <tr
                            key={row.asset.id}
                            className={
                              row.eligible
                                ? "hover:bg-slate-50"
                                : "bg-slate-50/60 opacity-60"
                            }
                          >
                            <td className="px-4 py-3">
                              <input
                                type="checkbox"
                                disabled={!row.eligible || bulkSaving}
                                checked={checked}
                                onChange={() =>
                                  toggleBulkAssetSelection(Number(row.asset.id))
                                }
                                className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                              />
                            </td>
                            <td className="px-4 py-3">
                              <div className="font-semibold text-slate-900">
                                {row.asset.name}
                              </div>
                              <div className="font-mono text-[11px] text-accent-blue">
                                {row.asset.assetCode}
                              </div>
                            </td>
                            <td className="px-4 py-3 text-slate-600">
                              {(row.asset.depreciationMethod || "STRAIGHT_LINE").replace(
                                /_/g,
                                " ",
                              )}{" "}
                              · {row.asset.usefulLifeYears || 5}y
                            </td>
                            <td className="px-4 py-3 font-semibold text-slate-700">
                              {formatCurrency(row.asset.currentBookValue)}
                            </td>
                            <td className="px-4 py-3 font-bold text-amber-700">
                              {formatCurrency(row.amount)}
                            </td>
                            <td className="px-4 py-3 font-bold text-emerald-700">
                              {formatCurrency(row.bookValueAfter)}
                            </td>
                            <td className="px-4 py-3">
                              {row.alreadyPostedForDate ? (
                                <span className="inline-flex rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                                  Already Posted ({bulkPeriodDate})
                                </span>
                              ) : row.amount <= 0 ? (
                                <span className="inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                                  Fully Depreciated / Exempt
                                </span>
                              ) : (
                                <span className="inline-flex rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                                  Ready
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4">
                <div className="text-xs text-slate-600">
                  Total Bulk Depreciation:{" "}
                  <span className="text-sm font-bold text-amber-700">
                    {formatCurrency(totalBulkDepreciationAmount)}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setShowBulkModal(false)}
                    className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold uppercase text-slate-600 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={bulkSaving || selectedBulkRows.length === 0}
                    className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2 text-xs font-bold uppercase text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Layers size={14} />
                    {bulkSaving
                      ? "Posting Bulk Run..."
                      : `Post Bulk Run (${selectedBulkRows.length} Assets)`}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
