"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Edit, Plus, RefreshCw, Save, Search, Trash2, X } from "lucide-react";
import {
  deleteFixedAsset,
  fetchAssetCategories,
  fetchFixedAssets,
  saveFixedAsset,
} from "@/services/asset-management/asset-management-service";
import { fetchEmployeeOptions } from "@/services/hr/employee-service";
import {
  fetchGoodsReceipts,
  getGoodsReceiptById,
} from "@/services/inventory/goods-receipt-service";
import type { GoodsReceiptDetailFormData, GoodsReceiptRecord } from "@/types/inventory/goods-receipt";
import type {
  AssetCategoryRecord,
  DepreciationMethod,
  FixedAssetRecord,
  FixedAssetStatus,
} from "@/types/asset-management/asset-management";

function formatCurrency(val: number) {
  return `৳${Number(val || 0).toLocaleString("en-BD", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function getStatusBadge(status: FixedAssetStatus) {
  switch (status) {
    case "ACTIVE":
      return "bg-emerald-100 text-emerald-800";
    case "IN_MAINTENANCE":
      return "bg-amber-100 text-amber-800";
    case "DISPOSED":
      return "bg-slate-200 text-slate-700";
    case "WRITTEN_OFF":
      return "bg-rose-100 text-rose-800";
    default:
      return "bg-blue-100 text-blue-800";
  }
}

export default function FixedAssetsRegisterPage() {
  const [assets, setAssets] = useState<FixedAssetRecord[]>([]);
  const [categories, setCategories] = useState<AssetCategoryRecord[]>([]);
  const [employees, setEmployees] = useState<{ value: string; label: string }[]>([]);
  const [goodsReceipts, setGoodsReceipts] = useState<GoodsReceiptRecord[]>([]);
  const [grnLines, setGrnLines] = useState<GoodsReceiptDetailFormData[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    assetCode: "",
    name: "",
    serialNumber: "",
    categoryId: "" as string | number,
    categoryName: "",
    depreciationMethod: "STRAIGHT_LINE" as DepreciationMethod,
    usefulLifeYears: 5,
    purchaseDate: new Date().toISOString().slice(0, 10),
    inServiceDate: new Date().toISOString().slice(0, 10),
    purchaseCost: 0,
    salvageValue: 0,
    accumulatedDepreciation: 0,
    assignedEmployeeId: "" as string | number,
    assignedEmployeeName: "",
    departmentName: "",
    locationName: "",
    vendorId: "" as string | number,
    vendorName: "",
    purchaseOrderId: "" as string | number,
    purchaseOrderNo: "",
    goodsReceiptId: "" as string | number,
    goodsReceiptNo: "",
    productId: "" as string | number,
    productName: "",
    warrantyExpiryDate: "",
    status: "ACTIVE" as FixedAssetStatus,
    notes: "",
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
        const [assetList, catList, empList, grnRes] = await Promise.all([
          fetchFixedAssets(),
          fetchAssetCategories(),
          fetchEmployeeOptions().catch(() => []),
          fetchGoodsReceipts({ page: 1, limit: 200 }).catch(() => ({ data: [], total: 0 })),
        ]);
        if (cancelled) return;
        setAssets(assetList);
        setCategories(catList);
        setEmployees(
          Array.isArray(empList)
            ? empList.map((e) => ({ value: String(e.value), label: e.label }))
            : [],
        );
        setGoodsReceipts(Array.isArray(grnRes.data) ? grnRes.data : []);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void fetchAll();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const filteredAssets = useMemo(() => {
    return assets.filter((a) => {
      if (statusFilter !== "ALL" && a.status !== statusFilter) return false;
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return (
        a.assetCode.toLowerCase().includes(q) ||
        a.name.toLowerCase().includes(q) ||
        (a.serialNumber || "").toLowerCase().includes(q) ||
        (a.categoryName || "").toLowerCase().includes(q) ||
        (a.assignedEmployeeName || "").toLowerCase().includes(q) ||
        (a.locationName || "").toLowerCase().includes(q)
      );
    });
  }, [assets, search, statusFilter]);

  const openCreate = () => {
    setEditingId(null);
    setGrnLines([]);
    const today = new Date().toISOString().slice(0, 10);
    setFormData({
      assetCode: "",
      name: "",
      serialNumber: "",
      categoryId: "",
      categoryName: "",
      depreciationMethod: "STRAIGHT_LINE",
      usefulLifeYears: 5,
      purchaseDate: today,
      inServiceDate: today,
      purchaseCost: 0,
      salvageValue: 0,
      accumulatedDepreciation: 0,
      assignedEmployeeId: "",
      assignedEmployeeName: "",
      departmentName: "",
      locationName: "",
      vendorId: "",
      vendorName: "",
      purchaseOrderId: "",
      purchaseOrderNo: "",
      goodsReceiptId: "",
      goodsReceiptNo: "",
      productId: "",
      productName: "",
      warrantyExpiryDate: "",
      status: "ACTIVE",
      notes: "",
    });
    setShowModal(true);
  };

  const openEdit = (asset: FixedAssetRecord) => {
    setEditingId(asset.id);
    setGrnLines([]);
    setFormData({
      assetCode: asset.assetCode,
      name: asset.name,
      serialNumber: asset.serialNumber || "",
      categoryId: asset.categoryId || "",
      categoryName: asset.categoryName || "",
      depreciationMethod: asset.depreciationMethod || "STRAIGHT_LINE",
      usefulLifeYears: Number(asset.usefulLifeYears || 5),
      purchaseDate: asset.purchaseDate ? String(asset.purchaseDate).slice(0, 10) : "",
      inServiceDate: asset.inServiceDate ? String(asset.inServiceDate).slice(0, 10) : "",
      purchaseCost: Number(asset.purchaseCost || 0),
      salvageValue: Number(asset.salvageValue || 0),
      accumulatedDepreciation: Number(asset.accumulatedDepreciation || 0),
      assignedEmployeeId: asset.assignedEmployeeId || "",
      assignedEmployeeName: asset.assignedEmployeeName || "",
      departmentName: asset.departmentName || "",
      locationName: asset.locationName || "",
      vendorId: asset.vendorId || "",
      vendorName: asset.vendorName || "",
      purchaseOrderId: asset.purchaseOrderId || "",
      purchaseOrderNo: asset.purchaseOrderNo || "",
      goodsReceiptId: asset.goodsReceiptId || "",
      goodsReceiptNo: asset.goodsReceiptNo || "",
      productId: asset.productId || "",
      productName: asset.productName || "",
      warrantyExpiryDate: asset.warrantyExpiryDate
        ? String(asset.warrantyExpiryDate).slice(0, 10)
        : "",
      status: asset.status || "ACTIVE",
      notes: asset.notes || "",
    });
    setShowModal(true);
  };

  const handleSelectGrn = async (grnIdStr: string) => {
    if (!grnIdStr) {
      setGrnLines([]);
      setFormData((prev) => ({
        ...prev,
        goodsReceiptId: "",
        goodsReceiptNo: "",
        purchaseOrderId: "",
        purchaseOrderNo: "",
        vendorId: "",
        vendorName: "",
      }));
      return;
    }
    const foundGrn = goodsReceipts.find((g) => String(g.id) === grnIdStr);
    try {
      const fullGrn = await getGoodsReceiptById(grnIdStr);
      const lines = fullGrn.details || [];
      setGrnLines(lines);
      const firstLine = lines[0];
      const firstSerial = firstLine?.serialNumbers
        ? firstLine.serialNumbers.split(",")[0]?.trim() || ""
        : "";
      setFormData((prev) => ({
        ...prev,
        goodsReceiptId: Number(grnIdStr),
        goodsReceiptNo: foundGrn?.grnNo || fullGrn.grnNo || `GRN-${grnIdStr}`,
        purchaseOrderId: foundGrn?.purchaseOrderId || fullGrn.purchaseOrderId || "",
        purchaseOrderNo:
          foundGrn?.purchaseOrderId || fullGrn.purchaseOrderId
            ? `PO #${foundGrn?.purchaseOrderId || fullGrn.purchaseOrderId}`
            : "",
        vendorId: foundGrn?.vendorId || fullGrn.vendorId || "",
        vendorName: foundGrn?.vendor || "",
        purchaseDate: fullGrn.grnDate
          ? String(fullGrn.grnDate).slice(0, 10)
          : prev.purchaseDate,
        inServiceDate: fullGrn.grnDate
          ? String(fullGrn.grnDate).slice(0, 10)
          : prev.inServiceDate,
        locationName: foundGrn?.warehouse || prev.locationName,
        ...(firstLine
          ? {
              productId: firstLine.productId,
              productName: firstLine.productName,
              name: prev.name || firstLine.productName,
              purchaseCost: Number(firstLine.unitCost || 0),
              serialNumber: prev.serialNumber || firstSerial,
            }
          : {}),
      }));
    } catch {
      setGrnLines([]);
    }
  };

  const handleSelectGrnLine = (productIdStr: string) => {
    const line = grnLines.find((l) => String(l.productId) === productIdStr);
    if (!line) return;
    const firstSerial = line.serialNumbers
      ? line.serialNumbers.split(",")[0]?.trim() || ""
      : "";
    setFormData((prev) => ({
      ...prev,
      productId: line.productId,
      productName: line.productName,
      name: line.productName || prev.name,
      purchaseCost: Number(line.unitCost || 0),
      serialNumber: firstSerial || prev.serialNumber,
    }));
  };

  const handleCategoryChange = (catIdStr: string) => {
    const found = categories.find((c) => String(c.id) === catIdStr);
    if (found) {
      const salvage = Number(
        ((Number(formData.purchaseCost || 0) * Number(found.salvagePercent || 0)) / 100).toFixed(2),
      );
      setFormData((prev) => ({
        ...prev,
        categoryId: found.id,
        categoryName: found.name,
        depreciationMethod: found.depreciationMethod,
        usefulLifeYears: found.usefulLifeYears,
        salvageValue: salvage,
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        categoryId: "",
        categoryName: "",
      }));
    }
  };

  const handleEmployeeChange = (empIdStr: string) => {
    const found = employees.find((e) => e.value === empIdStr);
    setFormData((prev) => ({
      ...prev,
      assignedEmployeeId: empIdStr ? Number(empIdStr) : "",
      assignedEmployeeName: found ? found.label : "",
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return;
    setSaving(true);
    try {
      await saveFixedAsset(
        {
          ...formData,
          categoryId: formData.categoryId ? Number(formData.categoryId) : undefined,
          assignedEmployeeId: formData.assignedEmployeeId
            ? Number(formData.assignedEmployeeId)
            : undefined,
          vendorId: formData.vendorId ? Number(formData.vendorId) : undefined,
          purchaseOrderId: formData.purchaseOrderId
            ? Number(formData.purchaseOrderId)
            : undefined,
          goodsReceiptId: formData.goodsReceiptId
            ? Number(formData.goodsReceiptId)
            : undefined,
          productId: formData.productId ? Number(formData.productId) : undefined,
        },
        editingId || undefined,
      );
      setShowModal(false);
      await loadData();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Delete this fixed asset?")) return;
    await deleteFixedAsset(id);
    await loadData();
  };

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Fixed Assets Register
          </h1>
          <p className="text-xs font-medium text-slate-500">
            Manage capitalized company assets, custodian assignments, and book values.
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
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-lg bg-accent-blue px-4 py-2 text-xs font-bold uppercase text-white shadow-sm hover:bg-blue-700"
          >
            <Plus size={15} />
            Register Asset
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {(["ALL", "ACTIVE", "IN_MAINTENANCE", "DISPOSED", "WRITTEN_OFF"] as const).map(
            (st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all ${
                  statusFilter === st
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {st.replaceAll("_", " ")}
              </button>
            ),
          )}
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            size={15}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search code, name, serial, custodian..."
            className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3.5 text-xs outline-none focus:border-accent-blue"
          />
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-5 py-4">Asset Code</th>
              <th className="px-5 py-4">Asset Name & Serial</th>
              <th className="px-5 py-4">Source (PO / GRN)</th>
              <th className="px-5 py-4">Category</th>
              <th className="px-5 py-4">Custodian / Location</th>
              <th className="px-5 py-4">Purchase Cost</th>
              <th className="px-5 py-4">Accum. Dep.</th>
              <th className="px-5 py-4">Net Book Value</th>
              <th className="px-5 py-4">Status</th>
              <th className="px-5 py-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={10} className="px-6 py-10 text-center text-slate-400">
                  Loading fixed assets...
                </td>
              </tr>
            ) : filteredAssets.length === 0 ? (
              <tr>
                <td colSpan={10} className="px-6 py-10 text-center text-slate-400">
                  No fixed assets found.
                </td>
              </tr>
            ) : (
              filteredAssets.map((asset) => (
                <tr key={asset.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-4 font-mono text-xs font-bold text-accent-blue">
                    {asset.assetCode}
                  </td>
                  <td className="px-5 py-4">
                    <div className="font-semibold text-slate-900">{asset.name}</div>
                    {asset.serialNumber && (
                      <div className="text-xs text-slate-500">
                        SN: {asset.serialNumber}
                      </div>
                    )}
                  </td>
                  <td className="px-5 py-4 text-xs text-slate-600">
                    {asset.goodsReceiptNo || asset.purchaseOrderNo || asset.vendorName ? (
                      <div className="space-y-0.5">
                        {asset.goodsReceiptNo && (
                          <div className="font-mono font-bold text-indigo-700">
                            {asset.goodsReceiptNo}
                          </div>
                        )}
                        {asset.purchaseOrderNo && (
                          <div className="text-[11px] font-semibold text-slate-500">
                            {asset.purchaseOrderNo}
                          </div>
                        )}
                        {asset.vendorName && (
                          <div className="text-[11px] text-slate-400">
                            {asset.vendorName}
                          </div>
                        )}
                      </div>
                    ) : (
                      <span className="text-slate-400">Direct Entry</span>
                    )}
                  </td>
                  <td className="px-5 py-4 text-xs font-semibold text-slate-700">
                    {asset.categoryName || "—"}
                  </td>
                  <td className="px-5 py-4 text-xs text-slate-600">
                    <div className="font-semibold text-slate-800">
                      {asset.assignedEmployeeName || "Unassigned"}
                    </div>
                    {asset.locationName && (
                      <div className="text-[11px] text-slate-500">
                        {asset.locationName}
                      </div>
                    )}
                  </td>
                  <td className="px-5 py-4 text-xs font-semibold text-slate-700">
                    {formatCurrency(asset.purchaseCost)}
                  </td>
                  <td className="px-5 py-4 text-xs font-semibold text-amber-700">
                    {formatCurrency(asset.accumulatedDepreciation)}
                  </td>
                  <td className="px-5 py-4 text-xs font-bold text-emerald-700">
                    {formatCurrency(asset.currentBookValue)}
                  </td>
                  <td className="px-5 py-4">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${getStatusBadge(
                        asset.status,
                      )}`}
                    >
                      {asset.status.replaceAll("_", " ")}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(asset)}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-blue-600"
                        title="Edit"
                      >
                        <Edit size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(asset.id)}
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
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-6 flex items-center justify-between border-b border-slate-100 pb-4">
              <h2 className="text-base font-bold text-slate-900">
                {editingId ? "Edit Fixed Asset" : "Register Fixed Asset"}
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
              <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-4">
                <div className="mb-2 text-xs font-bold uppercase tracking-wider text-indigo-800">
                  Link Procurement Source (GRN / Purchase Order)
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-bold uppercase text-slate-500">
                      Goods Receipt (GRN)
                    </label>
                    <select
                      value={String(formData.goodsReceiptId || "")}
                      onChange={(e) => void handleSelectGrn(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-accent-blue"
                    >
                      <option value="">Direct / Manual Capitalization</option>
                      {goodsReceipts.map((grn) => (
                        <option key={grn.id} value={grn.id}>
                          {grn.grnNo || `GRN #${grn.id}`} — {grn.vendor || "Vendor"} (৳{grn.totalAmount})
                        </option>
                      ))}
                    </select>
                  </div>

                  {grnLines.length > 0 ? (
                    <div>
                      <label className="mb-1 block text-[11px] font-bold uppercase text-slate-500">
                        Received Item Line
                      </label>
                      <select
                        value={String(formData.productId || "")}
                        onChange={(e) => handleSelectGrnLine(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-accent-blue"
                      >
                        {grnLines.map((line) => (
                          <option key={line.id} value={line.productId}>
                            {line.productName} (Qty: {line.quantity}, Unit Cost: ৳{line.unitCost})
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    <div>
                      <label className="mb-1 block text-[11px] font-bold uppercase text-slate-500">
                        PO / Vendor Reference
                      </label>
                      <input
                        value={
                          [formData.purchaseOrderNo, formData.vendorName]
                            .filter(Boolean)
                            .join(" · ") || ""
                        }
                        onChange={(e) =>
                          setFormData({ ...formData, vendorName: e.target.value })
                        }
                        placeholder="Optional PO or Vendor name"
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-accent-blue"
                      />
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                    Asset Code
                  </label>
                  <input
                    value={formData.assetCode}
                    onChange={(e) =>
                      setFormData({ ...formData, assetCode: e.target.value })
                    }
                    placeholder="Auto-generated"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-accent-blue"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                    Asset Name *
                  </label>
                  <input
                    required
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    placeholder="e.g. MacBook Pro 16 M3, Toyota HiAce"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-accent-blue"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                    Category
                  </label>
                  <select
                    value={String(formData.categoryId || "")}
                    onChange={(e) => handleCategoryChange(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-accent-blue"
                  >
                    <option value="">Select Category...</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                    Serial / Tag No
                  </label>
                  <input
                    value={formData.serialNumber}
                    onChange={(e) =>
                      setFormData({ ...formData, serialNumber: e.target.value })
                    }
                    placeholder="Serial number"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-accent-blue"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                    Status
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        status: e.target.value as FixedAssetStatus,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-accent-blue"
                  >
                    <option value="ACTIVE">Active</option>
                    <option value="IN_MAINTENANCE">In Maintenance</option>
                    <option value="DRAFT">Draft</option>
                    <option value="DISPOSED">Disposed</option>
                    <option value="WRITTEN_OFF">Written Off</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                    Purchase Date
                  </label>
                  <input
                    type="date"
                    value={formData.purchaseDate}
                    onChange={(e) =>
                      setFormData({ ...formData, purchaseDate: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-accent-blue"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                    Purchase Cost (৳) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={formData.purchaseCost}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        purchaseCost: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-accent-blue"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                    Salvage Value (৳)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.salvageValue}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        salvageValue: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-accent-blue"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                    Depreciation Method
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
                    Accumulated Dep. (৳)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.accumulatedDepreciation}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        accumulatedDepreciation: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-accent-blue"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                    Assigned Employee
                  </label>
                  <select
                    value={String(formData.assignedEmployeeId || "")}
                    onChange={(e) => handleEmployeeChange(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-accent-blue"
                  >
                    <option value="">Unassigned</option>
                    {employees.map((emp) => (
                      <option key={emp.value} value={emp.value}>
                        {emp.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                    Department
                  </label>
                  <input
                    value={formData.departmentName}
                    onChange={(e) =>
                      setFormData({ ...formData, departmentName: e.target.value })
                    }
                    placeholder="e.g. IT, Operations"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-accent-blue"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                    Location / Branch
                  </label>
                  <input
                    value={formData.locationName}
                    onChange={(e) =>
                      setFormData({ ...formData, locationName: e.target.value })
                    }
                    placeholder="e.g. HQ 3rd Floor"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-accent-blue"
                  />
                </div>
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
                  {saving ? "Saving..." : "Save Asset"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
