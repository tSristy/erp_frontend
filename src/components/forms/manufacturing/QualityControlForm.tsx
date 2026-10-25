"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Loader2, Save, ShieldCheck } from "lucide-react";
import {
  buildQualityInspectionPayload,
  createEmptyQualityInspectionFormData,
  createQualityInspection,
  fetchQualityInspectionDependencies,
  getQualityInspectionById,
  updateQualityInspection,
} from "@/services/production/quality-control-service";
import type { ManufacturingQcStatus } from "@/types/production/manufacturing-order";
import type {
  QualityInspectionDependencies,
  QualityInspectionFormData,
} from "@/types/production/quality-control";

interface QualityControlFormProps {
  id?: string | number;
  initialData?: Partial<QualityInspectionFormData>;
  isEdit?: boolean;
  readOnly?: boolean;
}

const QC_STATUS_OPTIONS: { value: ManufacturingQcStatus; label: string }[] = [
  { value: "PENDING", label: "PENDING" },
  { value: "PASSED", label: "PASSED" },
  { value: "PARTIALLY_PASSED", label: "PARTIALLY PASSED" },
  { value: "FAILED", label: "FAILED" },
];

export default function QualityControlForm({
  id,
  initialData,
  isEdit = false,
  readOnly = false,
}: QualityControlFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const preselectedOrderId = searchParams.get("manufacturingOrderId") || "";

  const [formData, setFormData] = useState<QualityInspectionFormData>(() => ({
    ...createEmptyQualityInspectionFormData(),
    ...(preselectedOrderId ? { manufacturingOrderId: preselectedOrderId } : {}),
    ...initialData,
  }));
  const [dependencies, setDependencies] = useState<QualityInspectionDependencies>({
    manufacturingOrders: [],
    inspectors: [],
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const [deps, existingRecord] = await Promise.all([
          fetchQualityInspectionDependencies(),
          id ? getQualityInspectionById(id) : Promise.resolve(null),
        ]);
        if (!active) return;
        setDependencies(deps);

        if (existingRecord) {
          setFormData(existingRecord);
        } else if (preselectedOrderId) {
          const matchedOrder = deps.manufacturingOrders.find(
            (o) => String(o.value) === String(preselectedOrderId),
          );
          if (matchedOrder) {
            const defaultQty = String(matchedOrder.plannedQuantity || 1);
            setFormData((prev) => ({
              ...prev,
              manufacturingOrderId: String(matchedOrder.value),
              inspectedQuantity: defaultQty,
              passedQuantity: defaultQty,
              rejectedQuantity: "0",
              reworkQuantity: "0",
              status: "PASSED",
            }));
          }
        }
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : "Failed to load Quality Inspection data.",
        );
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [id, preselectedOrderId]);

  const selectedOrder = useMemo(
    () =>
      dependencies.manufacturingOrders.find(
        (item) => String(item.value) === String(formData.manufacturingOrderId),
      ),
    [dependencies.manufacturingOrders, formData.manufacturingOrderId],
  );

  const handleOrderSelect = (orderId: string) => {
    const order = dependencies.manufacturingOrders.find(
      (item) => String(item.value) === String(orderId),
    );
    const defaultQty = order ? String(order.plannedQuantity || 1) : formData.inspectedQuantity;
    setFormData((prev) => ({
      ...prev,
      manufacturingOrderId: orderId,
      inspectedQuantity: defaultQty,
      passedQuantity: defaultQty,
      rejectedQuantity: "0",
      reworkQuantity: "0",
      status: "PASSED",
    }));
  };

  const handleQuantityChange = (
    field: "inspectedQuantity" | "passedQuantity" | "rejectedQuantity" | "reworkQuantity",
    value: string,
  ) => {
    setFormData((prev) => {
      const next = { ...prev, [field]: value };
      const inspected = Number(next.inspectedQuantity) || 0;
      let passed = Number(next.passedQuantity) || 0;
      const rejected = Number(next.rejectedQuantity) || 0;
      const rework = Number(next.reworkQuantity) || 0;

      if (field === "inspectedQuantity") {
        passed = Math.max(inspected - rejected - rework, 0);
        next.passedQuantity = String(passed);
      } else if (field === "rejectedQuantity" || field === "reworkQuantity") {
        passed = Math.max(inspected - rejected - rework, 0);
        next.passedQuantity = String(passed);
      }

      if (inspected <= 0) {
        next.status = "PENDING";
      } else if (rejected === 0 && rework === 0 && passed > 0) {
        next.status = "PASSED";
      } else if (passed > 0) {
        next.status = "PARTIALLY_PASSED";
      } else {
        next.status = "FAILED";
      }
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (readOnly) return;

    setSaving(true);
    setError("");
    try {
      const payload = buildQualityInspectionPayload(formData);
      if (isEdit && id) {
        await updateQualityInspection(id, payload);
      } else {
        await createQualityInspection(payload);
      }
      router.push("/manufacturing/qc");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save Quality Inspection.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[320px] items-center justify-center rounded-xl border border-gray-200 bg-white p-8 shadow-sm">
        <div className="flex items-center gap-3 text-sm text-gray-600">
          <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
          Loading Quality Inspection...
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-6 flex items-center gap-4">
        <button
          type="button"
          onClick={() => router.push("/manufacturing/qc")}
          className="rounded-full p-2 text-gray-600 transition-colors hover:bg-gray-100"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {readOnly
              ? "Quality Inspection Details"
              : isEdit
                ? "Edit Quality Inspection"
                : "New Quality Inspection"}
          </h1>
        </div>
      </div>

      {error && (
        <div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm"
      >
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Inspection No.
            </label>
            <input
              type="text"
              value={formData.inspectionNo}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, inspectionNo: e.target.value }))
              }
              disabled={readOnly}
              placeholder="Auto-generated (e.g. QC-0001)"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none disabled:bg-gray-50"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Inspection Date <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              required
              disabled={readOnly}
              value={formData.inspectionDate}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, inspectionDate: e.target.value }))
              }
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none disabled:bg-gray-50"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Manufacturing Order <span className="text-red-500">*</span>
            </label>
            <select
              required
              disabled={readOnly}
              value={formData.manufacturingOrderId}
              onChange={(e) => handleOrderSelect(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none disabled:bg-gray-50"
            >
              <option value="">Select Manufacturing Order</option>
              {dependencies.manufacturingOrders.map((order) => (
                <option key={order.value} value={order.value}>
                  {order.label} (Planned: {order.plannedQuantity})
                </option>
              ))}
            </select>
            {selectedOrder && (
              <p className="mt-1 text-xs text-gray-500">{selectedOrder.meta}</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              QC Inspector
            </label>
            <select
              disabled={readOnly}
              value={formData.inspectorId}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, inspectorId: e.target.value }))
              }
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none disabled:bg-gray-50"
            >
              <option value="">Select Inspector</option>
              {dependencies.inspectors.map((inspector) => (
                <option key={inspector.value} value={inspector.value}>
                  {inspector.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="border-t border-gray-100 pt-6">
          <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-gray-900">
            <ShieldCheck className="h-4 w-4 text-blue-600" />
            Inspection Quantities & Result
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-700">
                Inspected Qty <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                step="any"
                min="0.000001"
                required
                disabled={readOnly}
                value={formData.inspectedQuantity}
                onChange={(e) =>
                  handleQuantityChange("inspectedQuantity", e.target.value)
                }
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none disabled:bg-gray-50"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-emerald-700">
                Passed Qty
              </label>
              <input
                type="number"
                step="any"
                min="0"
                disabled={readOnly}
                value={formData.passedQuantity}
                onChange={(e) => handleQuantityChange("passedQuantity", e.target.value)}
                className="w-full rounded-lg border border-emerald-300 bg-emerald-50/40 px-3 py-2 text-sm font-medium text-emerald-900 focus:border-emerald-500 focus:outline-none disabled:bg-gray-50"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-red-700">
                Rejected / Scrap Qty
              </label>
              <input
                type="number"
                step="any"
                min="0"
                disabled={readOnly}
                value={formData.rejectedQuantity}
                onChange={(e) =>
                  handleQuantityChange("rejectedQuantity", e.target.value)
                }
                className="w-full rounded-lg border border-red-300 bg-red-50/40 px-3 py-2 text-sm font-medium text-red-900 focus:border-red-500 focus:outline-none disabled:bg-gray-50"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-amber-700">
                Rework Qty
              </label>
              <input
                type="number"
                step="any"
                min="0"
                disabled={readOnly}
                value={formData.reworkQuantity}
                onChange={(e) => handleQuantityChange("reworkQuantity", e.target.value)}
                className="w-full rounded-lg border border-amber-300 bg-amber-50/40 px-3 py-2 text-sm font-medium text-amber-900 focus:border-amber-500 focus:outline-none disabled:bg-gray-50"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-gray-700">
                QC Status
              </label>
              <select
                disabled={readOnly}
                value={formData.status}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    status: e.target.value as ManufacturingQcStatus,
                  }))
                }
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-semibold focus:border-blue-500 focus:outline-none disabled:bg-gray-50"
              >
                {QC_STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Defect Reason (if any)
            </label>
            <input
              type="text"
              disabled={readOnly}
              value={formData.defectReason}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, defectReason: e.target.value }))
              }
              placeholder="e.g. Surface scratch, dimension mismatch"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none disabled:bg-gray-50"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Inspector Remarks
            </label>
            <input
              type="text"
              disabled={readOnly}
              value={formData.remarks}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, remarks: e.target.value }))
              }
              placeholder="Inspection findings or notes"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none disabled:bg-gray-50"
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 border-t border-gray-100 pt-4">
          <button
            type="button"
            onClick={() => router.push("/manufacturing/qc")}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            {readOnly ? "Back" : "Cancel"}
          </button>
          {!readOnly && (
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              {saving ? "Saving..." : "Save Inspection"}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
