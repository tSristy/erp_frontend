"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Plus, RefreshCw, Save, Trash2, X } from "lucide-react";
import {
  deleteDepreciationEntry,
  fetchDepreciationEntries,
  fetchFixedAssets,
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
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    entryNumber: "",
    assetId: "" as string | number,
    periodDate: new Date().toISOString().slice(0, 10),
    depreciationAmount: 0,
    status: "POSTED" as DepreciationEntryStatus,
    remarks: "",
  });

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

  const handleSelectAsset = (assetIdStr: string) => {
    const asset = assets.find((a) => String(a.id) === assetIdStr);
    if (!asset) {
      setFormData((prev) => ({ ...prev, assetId: "", depreciationAmount: 0 }));
      return;
    }
    const depreciableBase = Math.max(
      0,
      Number(asset.purchaseCost || 0) - Number(asset.salvageValue || 0),
    );
    const months = Math.max(1, Number(asset.usefulLifeYears || 5) * 12);
    const monthlyDep = Number((depreciableBase / months).toFixed(2));
    const maxRemaining = Math.max(
      0,
      Number(asset.currentBookValue || 0) - Number(asset.salvageValue || 0),
    );

    setFormData((prev) => ({
      ...prev,
      assetId: asset.id,
      depreciationAmount: Math.min(monthlyDep, maxRemaining),
    }));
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
      await loadData();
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

        <div className="flex items-center gap-2">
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
            onClick={() => {
              setFormData({
                entryNumber: "",
                assetId: "",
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

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
    </div>
  );
}
