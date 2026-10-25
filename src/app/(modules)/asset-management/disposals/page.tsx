"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Plus, RefreshCw, Save, Trash2, X } from "lucide-react";
import {
  deleteAssetDisposal,
  fetchAssetDisposals,
  fetchFixedAssets,
  saveAssetDisposal,
} from "@/services/asset-management/asset-management-service";
import type {
  AssetDisposalRecord,
  AssetDisposalType,
  FixedAssetRecord,
} from "@/types/asset-management/asset-management";

function formatCurrency(val: number) {
  return `৳${Number(val || 0).toLocaleString("en-BD", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function AssetDisposalsPage() {
  const [disposals, setDisposals] = useState<AssetDisposalRecord[]>([]);
  const [assets, setAssets] = useState<FixedAssetRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    assetId: "" as string | number,
    disposalDate: new Date().toISOString().slice(0, 10),
    disposalType: "SALE" as AssetDisposalType,
    saleAmount: 0,
    bookValueAtDisposal: 0,
    buyerName: "",
    reason: "",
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
        const [dispList, assetList] = await Promise.all([
          fetchAssetDisposals(),
          fetchFixedAssets(),
        ]);
        if (cancelled) return;
        setDisposals(dispList);
        setAssets(
          assetList.filter(
            (a) => a.status !== "DISPOSED" && a.status !== "WRITTEN_OFF",
          ),
        );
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
    setFormData((prev) => ({
      ...prev,
      assetId: assetIdStr,
      bookValueAtDisposal: Number(asset?.currentBookValue || 0),
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.assetId) return;
    setSaving(true);
    try {
      await saveAssetDisposal({
        assetId: Number(formData.assetId),
        disposalDate: formData.disposalDate,
        disposalType: formData.disposalType,
        saleAmount: Number(formData.saleAmount || 0),
        bookValueAtDisposal: Number(formData.bookValueAtDisposal || 0),
        buyerName: formData.buyerName,
        reason: formData.reason,
        status: "APPROVED",
      });
      setShowModal(false);
      await loadData();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Delete this disposal record?")) return;
    await deleteAssetDisposal(id);
    await loadData();
  };

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Asset Disposals & Write-Offs
          </h1>
          <p className="text-xs font-medium text-slate-500">
            Retire, sell, or write off fixed assets and calculate gain/loss on disposal.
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
                assetId: "",
                disposalDate: new Date().toISOString().slice(0, 10),
                disposalType: "SALE",
                saleAmount: 0,
                bookValueAtDisposal: 0,
                buyerName: "",
                reason: "",
              });
              setShowModal(true);
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-xs font-bold uppercase text-white shadow-sm hover:bg-rose-700"
          >
            <Plus size={15} />
            Record Disposal
          </button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-6 py-4">Disposal No</th>
              <th className="px-6 py-4">Date</th>
              <th className="px-6 py-4">Asset</th>
              <th className="px-6 py-4">Type</th>
              <th className="px-6 py-4">Book Value</th>
              <th className="px-6 py-4">Sale Proceeds</th>
              <th className="px-6 py-4">Gain / (Loss)</th>
              <th className="px-6 py-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={8} className="px-6 py-10 text-center text-slate-400">
                  Loading asset disposals...
                </td>
              </tr>
            ) : disposals.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-6 py-10 text-center text-slate-400">
                  No asset disposals recorded yet.
                </td>
              </tr>
            ) : (
              disposals.map((disp) => {
                const gainLoss = Number(disp.gainLossAmount || 0);
                return (
                  <tr key={disp.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-4 font-mono text-xs font-bold text-slate-700">
                      {disp.disposalNumber}
                    </td>
                    <td className="px-6 py-4 text-xs font-semibold text-slate-600">
                      {disp.disposalDate}
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-semibold text-slate-900">
                        {disp.assetName || `Asset #${disp.assetId}`}
                      </div>
                      {disp.assetCode && (
                        <div className="font-mono text-xs text-accent-blue">
                          {disp.assetCode}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 text-xs font-bold text-slate-700">
                      {disp.disposalType.replaceAll("_", " ")}
                    </td>
                    <td className="px-6 py-4 text-xs font-semibold text-slate-700">
                      {formatCurrency(disp.bookValueAtDisposal)}
                    </td>
                    <td className="px-6 py-4 text-xs font-semibold text-slate-700">
                      {formatCurrency(disp.saleAmount)}
                    </td>
                    <td
                      className={`px-6 py-4 text-xs font-bold ${
                        gainLoss >= 0 ? "text-emerald-700" : "text-rose-600"
                      }`}
                    >
                      {formatCurrency(gainLoss)}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => void handleDelete(disp.id)}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                        title="Delete"
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-6 flex items-center justify-between border-b border-slate-100 pb-4">
              <h2 className="text-base font-bold text-slate-900">
                Dispose / Write-Off Asset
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
                  <option value="">Select Asset to Dispose...</option>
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
                    Disposal Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.disposalDate}
                    onChange={(e) =>
                      setFormData({ ...formData, disposalDate: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-accent-blue"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                    Disposal Type *
                  </label>
                  <select
                    value={formData.disposalType}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        disposalType: e.target.value as AssetDisposalType,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-accent-blue"
                  >
                    <option value="SALE">Sale</option>
                    <option value="SCRAP">Scrap</option>
                    <option value="WRITE_OFF">Write-Off</option>
                    <option value="DONATION">Donation</option>
                    <option value="LOST">Lost / Stolen</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                    Book Value at Disposal (৳)
                  </label>
                  <input
                    type="number"
                    disabled
                    value={formData.bookValueAtDisposal}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                    Sale Proceeds (৳)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.saleAmount}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        saleAmount: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-accent-blue"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                  Buyer / Recipient
                </label>
                <input
                  value={formData.buyerName}
                  onChange={(e) =>
                    setFormData({ ...formData, buyerName: e.target.value })
                  }
                  placeholder="Optional buyer name"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-accent-blue"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                  Reason
                </label>
                <input
                  value={formData.reason}
                  onChange={(e) =>
                    setFormData({ ...formData, reason: e.target.value })
                  }
                  placeholder="End of useful life / damaged beyond repair"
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
                  className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2 text-xs font-bold uppercase text-white hover:bg-rose-700 disabled:opacity-50"
                >
                  <Save size={14} />
                  {saving ? "Saving..." : "Confirm Disposal"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
