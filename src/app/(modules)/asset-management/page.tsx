"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowRightLeft,
  BarChart2,
  Box,
  Landmark,
  List,
  Plus,
  Trash2,
  TrendingDown,
  Wrench,
} from "lucide-react";
import {
  fetchAssetCategories,
  fetchDepreciationEntries,
  fetchFixedAssets,
} from "@/services/asset-management/asset-management-service";
import type {
  AssetCategoryRecord,
  AssetDepreciationEntryRecord,
  FixedAssetRecord,
} from "@/types/asset-management/asset-management";

function formatCurrency(value: number) {
  return `৳${Number(value || 0).toLocaleString("en-BD", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function AssetManagementDashboardPage() {
  const router = useRouter();
  const [assets, setAssets] = useState<FixedAssetRecord[]>([]);
  const [categories, setCategories] = useState<AssetCategoryRecord[]>([]);
  const [depEntries, setDepEntries] = useState<AssetDepreciationEntryRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const [a, c, d] = await Promise.all([
          fetchFixedAssets(),
          fetchAssetCategories(),
          fetchDepreciationEntries(),
        ]);
        if (cancelled) return;
        setAssets(a);
        setCategories(c);
        setDepEntries(d);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const stats = useMemo(() => {
    const activeAssets = assets.filter((a) => a.status === "ACTIVE");
    const totalCost = assets.reduce((s, a) => s + Number(a.purchaseCost || 0), 0);
    const totalDep = assets.reduce(
      (s, a) => s + Number(a.accumulatedDepreciation || 0),
      0,
    );
    const netBookValue = assets.reduce(
      (s, a) => s + Number(a.currentBookValue || 0),
      0,
    );
    const inMaintenance = assets.filter((a) => a.status === "IN_MAINTENANCE").length;

    return {
      totalCount: assets.length,
      activeCount: activeAssets.length,
      inMaintenance,
      totalCost,
      totalDep,
      netBookValue,
      categoriesCount: categories.length,
      depRunsCount: depEntries.length,
    };
  }, [assets, categories, depEntries]);

  return (
    <div className="min-h-screen bg-slate-50 p-10 font-sans">
      <div className="mb-10 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-slate-900">
            Fixed Asset Management
          </h1>
          <p className="mt-1 text-sm font-medium text-slate-500">
            Monitor company assets, book values, depreciation schedules, transfers, and disposals.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.push("/asset-management/assets")}
            className="inline-flex items-center gap-2 rounded-xl bg-accent-blue px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-sm hover:bg-blue-700"
          >
            <Plus size={16} />
            Register New Asset
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="mb-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
        <div className="flex flex-col justify-between rounded-3xl border border-slate-100 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Active Fixed Assets
            </span>
            <div className="rounded-xl bg-blue-100 p-2 text-blue-600">
              <Box size={20} />
            </div>
          </div>
          <div>
            <span className="text-3xl font-black text-slate-900">
              {loading ? "—" : stats.activeCount}
            </span>
            <p className="mt-2 text-xs font-bold text-slate-500">
              Total Registered: {stats.totalCount} ({stats.categoriesCount} Categories)
            </p>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-3xl border border-slate-100 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Original Purchase Cost
            </span>
            <div className="rounded-xl bg-indigo-100 p-2 text-indigo-600">
              <Landmark size={20} />
            </div>
          </div>
          <div>
            <span className="text-2xl font-black text-slate-900">
              {loading ? "—" : formatCurrency(stats.totalCost)}
            </span>
            <p className="mt-2 text-xs font-bold text-indigo-600">
              Capitalized Asset Value
            </p>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-3xl border border-slate-100 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Accumulated Depreciation
            </span>
            <div className="rounded-xl bg-amber-100 p-2 text-amber-600">
              <TrendingDown size={20} />
            </div>
          </div>
          <div>
            <span className="text-2xl font-black text-slate-900">
              {loading ? "—" : formatCurrency(stats.totalDep)}
            </span>
            <p className="mt-2 text-xs font-bold text-amber-600">
              {stats.depRunsCount} Depreciation Entries Posted
            </p>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-3xl border border-slate-100 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Current Net Book Value
            </span>
            <div className="rounded-xl bg-emerald-100 p-2 text-emerald-600">
              <Wrench size={20} />
            </div>
          </div>
          <div>
            <span className="text-2xl font-black text-emerald-700">
              {loading ? "—" : formatCurrency(stats.netBookValue)}
            </span>
            <p className="mt-2 text-xs font-bold text-slate-500">
              {stats.inMaintenance} Assets in Maintenance
            </p>
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="rounded-3xl border border-slate-100 bg-white p-8 shadow-sm lg:col-span-2">
          <div className="mb-6 flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">
              Recent Fixed Assets
            </h2>
            <button
              type="button"
              onClick={() => router.push("/asset-management/assets")}
              className="text-xs font-bold uppercase tracking-wider text-accent-blue hover:underline"
            >
              View All Assets
            </button>
          </div>

          {assets.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 p-10 text-center text-sm text-slate-400">
              No fixed assets registered yet. Click &ldquo;Register New Asset&rdquo; to add your first asset.
            </div>
          ) : (
            <div className="space-y-3">
              {assets.slice(0, 6).map((asset) => (
                <div
                  key={asset.id}
                  className="flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50 p-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-accent-blue">
                        {asset.assetCode}
                      </span>
                      <span className="font-bold text-slate-900">{asset.name}</span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {asset.categoryName || "Uncategorized"} ·{" "}
                      {asset.assignedEmployeeName || asset.locationName || "Unassigned"}
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-black text-slate-900">
                      {formatCurrency(asset.currentBookValue)}
                    </div>
                    <span className="text-[11px] font-semibold text-slate-400">
                      Cost: {formatCurrency(asset.purchaseCost)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-3xl bg-slate-900 p-8 text-white shadow-xl">
          <h2 className="mb-6 text-lg font-bold text-white">Asset Operations</h2>
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => router.push("/asset-management/categories")}
              className="flex w-full items-center justify-between rounded-2xl bg-white/10 p-4 text-sm font-bold transition-colors hover:bg-white/20"
            >
              <span className="flex items-center gap-2.5">
                <List size={17} />
                Asset Categories
              </span>
              <ArrowRight size={17} />
            </button>

            <button
              type="button"
              onClick={() => router.push("/asset-management/assets")}
              className="flex w-full items-center justify-between rounded-2xl bg-white/10 p-4 text-sm font-bold transition-colors hover:bg-white/20"
            >
              <span className="flex items-center gap-2.5">
                <Box size={17} />
                Fixed Assets Register
              </span>
              <ArrowRight size={17} />
            </button>

            <button
              type="button"
              onClick={() => router.push("/asset-management/depreciation")}
              className="flex w-full items-center justify-between rounded-2xl bg-white/10 p-4 text-sm font-bold transition-colors hover:bg-white/20"
            >
              <span className="flex items-center gap-2.5">
                <TrendingDown size={17} />
                Depreciation Schedule & Run
              </span>
              <ArrowRight size={17} />
            </button>

            <button
              type="button"
              onClick={() => router.push("/asset-management/transfers")}
              className="flex w-full items-center justify-between rounded-2xl bg-white/10 p-4 text-sm font-bold transition-colors hover:bg-white/20"
            >
              <span className="flex items-center gap-2.5">
                <ArrowRightLeft size={17} />
                Asset Allocation & Transfers
              </span>
              <ArrowRight size={17} />
            </button>

            <button
              type="button"
              onClick={() => router.push("/asset-management/disposals")}
              className="flex w-full items-center justify-between rounded-2xl bg-white/10 p-4 text-sm font-bold transition-colors hover:bg-white/20"
            >
              <span className="flex items-center gap-2.5">
                <Trash2 size={17} />
                Asset Disposals & Write-Offs
              </span>
              <ArrowRight size={17} />
            </button>

            <button
              type="button"
              onClick={() => router.push("/asset-management/reports")}
              className="flex w-full items-center justify-between rounded-2xl bg-white/10 p-4 text-sm font-bold transition-colors hover:bg-white/20"
            >
              <span className="flex items-center gap-2.5">
                <BarChart2 size={17} />
                Fixed Asset Reports
              </span>
              <ArrowRight size={17} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
