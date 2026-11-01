"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Plus, RefreshCw, Save, Trash2, X } from "lucide-react";
import {
  deleteAssetTransfer,
  fetchAssetTransfers,
  fetchFixedAssets,
  saveAssetTransfer,
} from "@/services/asset-management/asset-management-service";
import { fetchDepartmentOptions } from "@/services/hr/department-service";
import { fetchEmployeeOptions } from "@/services/hr/employee-service";
import { fetchBranchOptions } from "@/services/organizations/branch-service";
import type {
  AssetTransferRecord,
  AssetTransferStatus,
  FixedAssetRecord,
} from "@/types/asset-management/asset-management";

export default function AssetTransfersPage() {
  const [transfers, setTransfers] = useState<AssetTransferRecord[]>([]);
  const [assets, setAssets] = useState<FixedAssetRecord[]>([]);
  const [employees, setEmployees] = useState<{ value: string; label: string }[]>([]);
  const [departments, setDepartments] = useState<{ value: string; label: string }[]>([]);
  const [branches, setBranches] = useState<{ value: string; label: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    assetId: "" as string | number,
    transferDate: new Date().toISOString().slice(0, 10),
    toEmployeeId: "" as string | number,
    toEmployeeName: "",
    toDepartmentId: "" as string | number,
    toDepartmentName: "",
    toLocation: "",
    reason: "",
    status: "COMPLETED" as AssetTransferStatus,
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
        const [trList, assetList, empList, deptList, branchList] = await Promise.all([
          fetchAssetTransfers(),
          fetchFixedAssets(),
          fetchEmployeeOptions().catch(() => []),
          fetchDepartmentOptions().catch(() => []),
          fetchBranchOptions().catch(() => []),
        ]);
        if (cancelled) return;
        setTransfers(trList);
        setAssets(assetList.filter((a) => a.status === "ACTIVE"));
        setEmployees(
          Array.isArray(empList)
            ? empList.map((e) => ({ value: String(e.value), label: e.label }))
            : [],
        );
        setDepartments(
          Array.isArray(deptList)
            ? deptList.map((d) => ({ value: String(d.value), label: d.label }))
            : [],
        );
        setBranches(
          Array.isArray(branchList)
            ? branchList.map((b) => ({ value: String(b.value), label: b.label }))
            : [],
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

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.assetId) return;
    setSaving(true);
    try {
      await saveAssetTransfer({
        assetId: Number(formData.assetId),
        transferDate: formData.transferDate,
        toEmployeeId: formData.toEmployeeId
          ? Number(formData.toEmployeeId)
          : undefined,
        toEmployeeName: formData.toEmployeeName,
        toDepartmentId: formData.toDepartmentId
          ? Number(formData.toDepartmentId)
          : undefined,
        toDepartmentName: formData.toDepartmentName,
        toLocation: formData.toLocation,
        reason: formData.reason,
        status: formData.status,
      });
      setShowModal(false);
      await loadData();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Delete this asset transfer record?")) return;
    await deleteAssetTransfer(id);
    await loadData();
  };

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Asset Allocation & Transfers
          </h1>
          <p className="text-xs font-medium text-slate-500">
            Track custodian handovers, department reassignments, and location transfers.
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
                transferDate: new Date().toISOString().slice(0, 10),
                toEmployeeId: "",
                toEmployeeName: "",
                toDepartmentId: "",
                toDepartmentName: "",
                toLocation: "",
                reason: "",
                status: "COMPLETED",
              });
              setShowModal(true);
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-accent-blue px-4 py-2 text-xs font-bold uppercase text-white shadow-sm hover:bg-blue-700"
          >
            <Plus size={15} />
            New Transfer
          </button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-6 py-4">Transfer No</th>
              <th className="px-6 py-4">Date</th>
              <th className="px-6 py-4">Asset</th>
              <th className="px-6 py-4">From Custodian / Location</th>
              <th className="px-6 py-4">To Custodian / Location</th>
              <th className="px-6 py-4">Reason</th>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={8} className="px-6 py-10 text-center text-slate-400">
                  Loading asset transfers...
                </td>
              </tr>
            ) : transfers.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-6 py-10 text-center text-slate-400">
                  No asset transfers recorded yet.
                </td>
              </tr>
            ) : (
              transfers.map((tr) => (
                <tr key={tr.id} className="hover:bg-slate-50/70">
                  <td className="px-6 py-4 font-mono text-xs font-bold text-slate-700">
                    {tr.transferNumber}
                  </td>
                  <td className="px-6 py-4 text-xs font-semibold text-slate-600">
                    {tr.transferDate}
                  </td>
                  <td className="px-6 py-4">
                    <div className="font-semibold text-slate-900">
                      {tr.assetName || `Asset #${tr.assetId}`}
                    </div>
                    {tr.assetCode && (
                      <div className="font-mono text-xs text-accent-blue">
                        {tr.assetCode}
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4 text-xs text-slate-600">
                    <div className="font-semibold text-slate-800">
                      {tr.fromEmployeeName || "Unassigned"}
                    </div>
                    {(tr.fromDepartmentName || tr.fromLocation) && (
                      <div className="text-[11px] text-slate-400">
                        {[tr.fromDepartmentName, tr.fromLocation]
                          .filter(Boolean)
                          .join(" · ")}
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4 text-xs text-slate-600">
                    <div className="font-semibold text-emerald-700">
                      {tr.toEmployeeName || "Unassigned"}
                    </div>
                    {(tr.toDepartmentName || tr.toLocation) && (
                      <div className="text-[11px] text-slate-500">
                        {[tr.toDepartmentName, tr.toLocation]
                          .filter(Boolean)
                          .join(" · ")}
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4 text-xs text-slate-600">
                    {tr.reason || "—"}
                  </td>
                  <td className="px-6 py-4">
                    <span className="inline-flex rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                      {tr.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button
                      type="button"
                      onClick={() => void handleDelete(tr.id)}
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
                Transfer / Allocate Fixed Asset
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
                  onChange={(e) =>
                    setFormData({ ...formData, assetId: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-accent-blue"
                >
                  <option value="">Select Active Asset...</option>
                  {assets.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.assetCode} — {a.name} (Current: {a.assignedEmployeeName || a.locationName || "Unassigned"})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                    Transfer Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.transferDate}
                    onChange={(e) =>
                      setFormData({ ...formData, transferDate: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-accent-blue"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                    Assign To Employee
                  </label>
                  <select
                    value={String(formData.toEmployeeId || "")}
                    onChange={(e) => {
                      const emp = employees.find((x) => x.value === e.target.value);
                      setFormData({
                        ...formData,
                        toEmployeeId: e.target.value,
                        toEmployeeName: emp ? emp.label : "",
                      });
                    }}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-accent-blue"
                  >
                    <option value="">Select Employee...</option>
                    {employees.map((emp) => (
                      <option key={emp.value} value={emp.value}>
                        {emp.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                    Target Department
                  </label>
                  <select
                    value={String(formData.toDepartmentId || "")}
                    onChange={(e) => {
                      const dept = departments.find((d) => d.value === e.target.value);
                      setFormData({
                        ...formData,
                        toDepartmentId: e.target.value,
                        toDepartmentName: dept ? dept.label : "",
                      });
                    }}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-accent-blue"
                  >
                    <option value="">Select Department...</option>
                    {departments.map((dept) => (
                      <option key={dept.value} value={dept.value}>
                        {dept.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                    Target Location / Branch
                  </label>
                  <select
                    value={formData.toLocation}
                    onChange={(e) =>
                      setFormData({ ...formData, toLocation: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-accent-blue"
                  >
                    <option value="">Select Branch...</option>
                    {branches.map((branch) => (
                      <option key={branch.value} value={branch.label}>
                        {branch.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                  Reason / Handover Notes
                </label>
                <input
                  value={formData.reason}
                  onChange={(e) =>
                    setFormData({ ...formData, reason: e.target.value })
                  }
                  placeholder="New employee onboarding / branch relocation"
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
                  {saving ? "Saving..." : "Confirm Transfer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
