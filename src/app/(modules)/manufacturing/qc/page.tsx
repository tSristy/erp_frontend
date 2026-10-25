"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Edit,
  Eye,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  XCircle,
} from "lucide-react";
import {
  deleteQualityInspection,
  fetchQualityInspectionDependencies,
  fetchQualityInspections,
} from "@/services/production/quality-control-service";
import type { ManufacturingQcStatus } from "@/types/production/manufacturing-order";
import type { QualityInspectionRecord } from "@/types/production/quality-control";

function getQcStatusBadge(status: ManufacturingQcStatus) {
  switch (status) {
    case "PASSED":
      return "bg-emerald-100 text-emerald-800 border-emerald-200";
    case "PARTIALLY_PASSED":
      return "bg-amber-100 text-amber-800 border-amber-200";
    case "FAILED":
      return "bg-red-100 text-red-800 border-red-200";
    default:
      return "bg-gray-100 text-gray-800 border-gray-200";
  }
}

export default function QualityControlListPage() {
  const router = useRouter();
  const [records, setRecords] = useState<QualityInspectionRecord[]>([]);
  const [inspectorMap, setInspectorMap] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    async function fetchAll() {
      setLoading(true);
      try {
        const [listRes, deps] = await Promise.all([
          fetchQualityInspections(),
          fetchQualityInspectionDependencies(),
        ]);
        if (cancelled) return;
        setRecords(listRes.data);
        const map: Record<string, string> = {};
        deps.inspectors.forEach((ins) => {
          map[String(ins.value)] = ins.label;
        });
        setInspectorMap(map);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void fetchAll();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const loadData = useCallback(() => {
    setReloadKey((prev) => prev + 1);
  }, []);

  const filteredRecords = useMemo(() => {
    return records.filter((item) => {
      if (statusFilter !== "ALL" && item.status !== statusFilter) {
        return false;
      }
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return (
        item.inspectionNo.toLowerCase().includes(q) ||
        item.manufacturingOrderNo.toLowerCase().includes(q) ||
        item.finishedGoodName.toLowerCase().includes(q) ||
        item.defectReason.toLowerCase().includes(q)
      );
    });
  }, [records, search, statusFilter]);

  const summary = useMemo(() => {
    const total = records.length;
    const passed = records.filter((r) => r.status === "PASSED").length;
    const partial = records.filter((r) => r.status === "PARTIALLY_PASSED").length;
    const failed = records.filter((r) => r.status === "FAILED").length;
    return { total, passed, partial, failed };
  }, [records]);

  const handleDelete = async (id: string | number) => {
    if (!window.confirm("Delete this Quality Inspection record?")) return;
    await deleteQualityInspection(id);
    await loadData();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Quality Control</h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadData}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => router.push("/manufacturing/qc/new")}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            New QC Inspection
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-gray-500">
              Total Inspections
            </span>
            <ShieldCheck className="h-5 w-5 text-blue-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-gray-900">{summary.total}</p>
        </div>

        <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-emerald-700">
              Passed
            </span>
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-emerald-900">{summary.passed}</p>
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-amber-700">
              Partially Passed
            </span>
            <ShieldCheck className="h-5 w-5 text-amber-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-amber-900">{summary.partial}</p>
        </div>

        <div className="rounded-xl border border-red-200 bg-red-50/40 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-red-700">
              Failed
            </span>
            <XCircle className="h-5 w-5 text-red-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-red-900">{summary.failed}</p>
        </div>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-gray-200 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search QC#, MO#, product..."
              className="w-full rounded-lg border border-gray-300 py-2 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
          >
            <option value="ALL">All Statuses</option>
            <option value="PENDING">PENDING</option>
            <option value="PASSED">PASSED</option>
            <option value="PARTIALLY_PASSED">PARTIALLY PASSED</option>
            <option value="FAILED">FAILED</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                  QC No.
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Date
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Manufacturing Order
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Finished Good
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Inspector
                </th>
                <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Inspected
                </th>
                <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Passed
                </th>
                <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Rejected
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Status
                </th>
                <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 bg-white">
              {loading ? (
                <tr>
                  <td colSpan={10} className="px-4 py-8 text-center text-sm text-gray-500">
                    Loading Quality Inspections...
                  </td>
                </tr>
              ) : filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-8 text-center text-sm text-gray-500">
                    No quality inspection records found.
                  </td>
                </tr>
              ) : (
                filteredRecords.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50/70">
                    <td className="whitespace-nowrap px-4 py-3 text-sm font-semibold text-gray-900">
                      {item.inspectionNo}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-600">
                      {item.inspectionDate}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-sm font-medium text-blue-600">
                      {item.manufacturingOrderNo || `MO #${item.manufacturingOrderId}`}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-800">
                      {item.finishedGoodName || "—"}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      {item.inspectorId
                        ? inspectorMap[String(item.inspectorId)] ||
                          `Employee #${item.inspectorId}`
                        : "—"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right text-sm font-medium text-gray-900">
                      {item.inspectedQuantity}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right text-sm font-semibold text-emerald-700">
                      {item.passedQuantity}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right text-sm font-semibold text-red-700">
                      {item.rejectedQuantity}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-sm">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getQcStatusBadge(item.status)}`}
                      >
                        {item.status.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right text-sm">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => router.push(`/manufacturing/qc/${item.id}`)}
                          className="rounded p-1.5 text-gray-500 hover:bg-gray-100 hover:text-gray-800"
                          title="View"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            router.push(`/manufacturing/qc/${item.id}?edit=true`)
                          }
                          className="rounded p-1.5 text-blue-600 hover:bg-blue-50"
                          title="Edit"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
                          className="rounded p-1.5 text-red-600 hover:bg-red-50"
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
