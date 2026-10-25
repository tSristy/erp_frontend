"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Edit, Plus, RefreshCw, Save, Trash2, X } from "lucide-react";
import {
  deleteAssetCategory,
  fetchAssetCategories,
  saveAssetCategory,
} from "@/services/asset-management/asset-management-service";
import { fetchAccounts } from "@/services/finance/account-service";
import type {
  AssetCategoryRecord,
  DepreciationMethod,
} from "@/types/asset-management/asset-management";
import type { AccountRecord } from "@/types/finance/account";

export default function AssetCategoriesPage() {
  const [categories, setCategories] = useState<AssetCategoryRecord[]>([]);
  const [accounts, setAccounts] = useState<AccountRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    code: "",
    name: "",
    description: "",
    depreciationMethod: "STRAIGHT_LINE" as DepreciationMethod,
    usefulLifeYears: 5,
    salvagePercent: 0,
    assetAccountId: "" as string | number,
    accumulatedDepAccountId: "" as string | number,
    depExpenseAccountId: "" as string | number,
    active: true,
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
        const [list, accRes] = await Promise.all([
          fetchAssetCategories(),
          fetchAccounts({ size: 200 }).catch(() => ({ data: [] })),
        ]);
        if (!cancelled) {
          setCategories(list);
          setAccounts(Array.isArray(accRes.data) ? accRes.data : []);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void fetchAll();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const getAccountLabel = (accountId?: number | null) => {
    if (!accountId) return null;
    const found = accounts.find((a) => Number(a.id) === Number(accountId));
    return found ? `${found.code} - ${found.name}` : `Account #${accountId}`;
  };

  const openCreate = () => {
    setEditingId(null);
    const defaultAssetAcc = accounts.find((a) => a.code === "1510");
    const defaultAccDepAcc = accounts.find((a) => a.code === "1520");
    const defaultDepExpAcc =
      accounts.find((a) => a.code === "5030") ||
      accounts.find((a) => a.code === "5010");
    setFormData({
      code: "",
      name: "",
      description: "",
      depreciationMethod: "STRAIGHT_LINE",
      usefulLifeYears: 5,
      salvagePercent: 0,
      assetAccountId: defaultAssetAcc?.id ? Number(defaultAssetAcc.id) : "",
      accumulatedDepAccountId: defaultAccDepAcc?.id
        ? Number(defaultAccDepAcc.id)
        : "",
      depExpenseAccountId: defaultDepExpAcc?.id
        ? Number(defaultDepExpAcc.id)
        : "",
      active: true,
    });
    setShowModal(true);
  };

  const openEdit = (cat: AssetCategoryRecord) => {
    setEditingId(cat.id);
    setFormData({
      code: cat.code,
      name: cat.name,
      description: cat.description || "",
      depreciationMethod: cat.depreciationMethod,
      usefulLifeYears: Number(cat.usefulLifeYears || 5),
      salvagePercent: Number(cat.salvagePercent || 0),
      assetAccountId: cat.assetAccountId || "",
      accumulatedDepAccountId: cat.accumulatedDepAccountId || "",
      depExpenseAccountId: cat.depExpenseAccountId || "",
      active: cat.active !== false,
    });
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return;
    setSaving(true);
    try {
      await saveAssetCategory(
        {
          ...formData,
          assetAccountId: formData.assetAccountId
            ? Number(formData.assetAccountId)
            : null,
          accumulatedDepAccountId: formData.accumulatedDepAccountId
            ? Number(formData.accumulatedDepAccountId)
            : null,
          depExpenseAccountId: formData.depExpenseAccountId
            ? Number(formData.depExpenseAccountId)
            : null,
        },
        editingId || undefined
      );
      setShowModal(false);
      loadData();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Delete this asset category?")) return;
    await deleteAssetCategory(id);
    loadData();
  };

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Asset Categories
          </h1>
          <p className="text-xs font-medium text-slate-500">
            Define default depreciation methods, useful life, salvage rules, and
            Finance GL accounts.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadData}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-bold uppercase text-slate-600 hover:bg-slate-50"
          >
            <RefreshCw size={14} />
            Refresh
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-lg bg-accent-blue px-4 py-2 text-xs font-bold uppercase text-white shadow-sm hover:bg-blue-700"
          >
            <Plus size={15} />
            New Category
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-6 py-4">Code</th>
              <th className="px-6 py-4">Category Name</th>
              <th className="px-6 py-4">Depreciation Method</th>
              <th className="px-6 py-4">Useful Life</th>
              <th className="px-6 py-4">Salvage %</th>
              <th className="px-6 py-4">Finance GL Accounts</th>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={8} className="px-6 py-10 text-center text-slate-400">
                  Loading asset categories...
                </td>
              </tr>
            ) : categories.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-6 py-10 text-center text-slate-400">
                  No asset categories found.
                </td>
              </tr>
            ) : (
              categories.map((cat) => (
                <tr key={cat.id} className="hover:bg-slate-50/70">
                  <td className="px-6 py-4 font-mono text-xs font-bold text-slate-700">
                    {cat.code}
                  </td>
                  <td className="px-6 py-4">
                    <div className="font-semibold text-slate-900">{cat.name}</div>
                    {cat.description && (
                      <div className="text-xs text-slate-500">{cat.description}</div>
                    )}
                  </td>
                  <td className="px-6 py-4 text-xs font-semibold text-slate-700">
                    {cat.depreciationMethod.replaceAll("_", " ")}
                  </td>
                  <td className="px-6 py-4 text-xs font-semibold text-slate-700">
                    {cat.usefulLifeYears} Years
                  </td>
                  <td className="px-6 py-4 text-xs font-semibold text-slate-700">
                    {Number(cat.salvagePercent || 0)}%
                  </td>
                  <td className="px-6 py-4 text-xs text-slate-600">
                    <div className="space-y-0.5">
                      <div>
                        <span className="font-semibold text-slate-500">Asset: </span>
                        {getAccountLabel(cat.assetAccountId) || "1510 - PPE (Default)"}
                      </div>
                      <div>
                        <span className="font-semibold text-slate-500">Acc. Dep: </span>
                        {getAccountLabel(cat.accumulatedDepAccountId) ||
                          "1520 - Accumulated Depreciation (Default)"}
                      </div>
                      <div>
                        <span className="font-semibold text-slate-500">Expense: </span>
                        {getAccountLabel(cat.depExpenseAccountId) ||
                          "5030 - Depreciation Expense (Default)"}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        cat.active !== false
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {cat.active !== false ? "ACTIVE" : "INACTIVE"}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(cat)}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-blue-600"
                        title="Edit"
                      >
                        <Edit size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(cat.id)}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                        title="Delete"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-6 flex items-center justify-between border-b border-slate-100 pb-4">
              <h2 className="text-base font-bold text-slate-900">
                {editingId ? "Edit Asset Category" : "Create Asset Category"}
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
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                    Code
                  </label>
                  <input
                    value={formData.code}
                    onChange={(e) =>
                      setFormData({ ...formData, code: e.target.value })
                    }
                    placeholder="Auto-generated if empty"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-accent-blue"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                    Category Name *
                  </label>
                  <input
                    required
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    placeholder="e.g. IT Equipment, Vehicles"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-accent-blue"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                    Method
                  </label>
                  <select
                    value={formData.depreciationMethod}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        depreciationMethod: e.target.value as DepreciationMethod,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-accent-blue"
                  >
                    <option value="STRAIGHT_LINE">Straight Line</option>
                    <option value="DECLINING_BALANCE">Declining Balance</option>
                    <option value="NO_DEPRECIATION">No Depreciation</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                    Useful Life (Years)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={formData.usefulLifeYears}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        usefulLifeYears: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-accent-blue"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                    Salvage %
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    value={formData.salvagePercent}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        salvagePercent: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-accent-blue"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                    Asset Cost GL Account
                  </label>
                  <select
                    value={formData.assetAccountId}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        assetAccountId: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-accent-blue"
                  >
                    <option value="">Default (1510 - PPE)</option>
                    {accounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.code} - {acc.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                    Accum. Dep. GL Account
                  </label>
                  <select
                    value={formData.accumulatedDepAccountId}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        accumulatedDepAccountId: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-accent-blue"
                  >
                    <option value="">Default (1520 - Accum. Dep.)</option>
                    {accounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.code} - {acc.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                    Dep. Expense GL Account
                  </label>
                  <select
                    value={formData.depExpenseAccountId}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        depExpenseAccountId: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-accent-blue"
                  >
                    <option value="">Default (5030 - Dep. Expense)</option>
                    {accounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.code} - {acc.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-accent-blue"
                />
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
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
                  {saving ? "Saving..." : "Save Category"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
