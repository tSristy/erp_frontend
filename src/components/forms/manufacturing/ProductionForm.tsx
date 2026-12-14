"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Barcode, CheckCircle2, Factory, ShieldCheck, Sparkles, Undo2 } from "lucide-react";
import type { InventorySelectOption } from "@/types/inventory/inventory";
import type { ManufacturingOrderRecord } from "@/types/production/manufacturing-order";
import {
  calculateRemainingQuantity,
  completeProductionOrder,
  getDefaultCompletionQuantity,
  getProductionCompletionOrderById,
} from "@/services/production/production-completion-service";
import { fetchQualityInspectionDependencies } from "@/services/production/quality-control-service";
import { fetchWarehouseOptions } from "@/services/inventory/warehouse-service";
import { fetchLocationOptions } from "@/services/organizations/location-service";

type ProductionFormProps = {
  id?: string | null;
};

function displayValue(value: string | number | null | undefined) {
  if (value === null || value === undefined || value === "") return "—";
  return String(value);
}

function parseSerialNumbers(raw: string): string[] {
  return raw
    .split(/[\n,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export default function ProductionForm({ id = null }: ProductionFormProps) {
  const router = useRouter();
  const [order, setOrder] = useState<ManufacturingOrderRecord | null>(null);
  const [inspectors, setInspectors] = useState<InventorySelectOption[]>([]);
  const [warehouseOptions, setWarehouseOptions] = useState<InventorySelectOption[]>([]);
  const [locationOptions, setLocationOptions] = useState<InventorySelectOption[]>([]);
  const [sourceLocationId, setSourceLocationId] = useState("");
  const [destinationLocationId, setDestinationLocationId] = useState("");
  const [producedQty, setProducedQty] = useState("");
  const [rejectedQty, setRejectedQty] = useState("0");
  const [batchNo, setBatchNo] = useState("");
  const [serialNumbersText, setSerialNumbersText] = useState("");
  const [qcInspectorId, setQcInspectorId] = useState("");
  const [qcNotes, setQcNotes] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function loadOrder() {
      try {
        setLoading(true);
        setLoadFailed(false);
        setErrorMessage("");

        if (!id) {
          throw new Error("Manufacturing Order ID is required for Production Completion.");
        }

        const [result, qcDeps, whOpts, locOpts] = await Promise.all([
          getProductionCompletionOrderById(id),
          fetchQualityInspectionDependencies().catch(() => ({
            manufacturingOrders: [],
            inspectors: [],
          })),
          fetchWarehouseOptions().catch(() => []),
          fetchLocationOptions().catch(() => []),
        ]);

        if (cancelled) return;

        setOrder(result);
        setInspectors(qcDeps.inspectors);
        setWarehouseOptions(whOpts);
        setLocationOptions(locOpts);
        setSourceLocationId(result.sourceLocationId || "");
        setDestinationLocationId(result.destinationLocationId || result.sourceLocationId || "");
        setProducedQty(
          result.qcPassedQuantity && result.qcPassedQuantity > 0
            ? String(result.qcPassedQuantity)
            : String(getDefaultCompletionQuantity(result)),
        );
        setRejectedQty(String(result.qcRejectedQuantity ?? 0));
        setBatchNo(
          result.batchNo ||
            (result.isBatchManaged ? `BATCH-${result.orderNo || result.id}` : ""),
        );
        setSerialNumbersText(
          Array.isArray(result.serialNumbers) && result.serialNumbers.length > 0
            ? result.serialNumbers.join("\n")
            : "",
        );
        setQcInspectorId(result.qcInspectorId || "");
        setQcNotes(result.qcNotes || "");
      } catch (error) {
        console.error("Failed to load Production Completion form:", error);

        if (!cancelled) {
          setOrder(null);
          setLoadFailed(true);
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Failed to load Production Completion data.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadOrder();

    return () => {
      cancelled = true;
    };
  }, [id, reloadKey]);

  const remainingQuantity = useMemo(
    () => (order ? calculateRemainingQuantity(order) : 0),
    [order],
  );

  const parsedSerials = useMemo(
    () => parseSerialNumbers(serialNumbersText),
    [serialNumbersText],
  );

  const expectedSerialCount = useMemo(() => {
    const qty = Number(producedQty);
    return Number.isFinite(qty) && qty > 0 ? Math.floor(qty) : 0;
  }, [producedQty]);

  const handleAutoGenerateSerials = () => {
    if (!order || expectedSerialCount <= 0) return;
    const prefix = (order.finishedGoodSku || order.orderNo || `FG${order.id}`)
      .replace(/[^A-Za-z0-9-]/g, "")
      .toUpperCase();
    const now = new Date();
    const dateStamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}`;
    const startIdx = Math.floor(Number(order.producedQuantity ?? 0)) + 1;

    const generated = Array.from({ length: expectedSerialCount }, (_, index) => {
      const seq = String(startIdx + index).padStart(3, "0");
      return `SN-${prefix}-${dateStamp}-${seq}`;
    });
    setSerialNumbersText(generated.join("\n"));
  };

  const isBinManagedWarehouse = useMemo(() => {
    if (!order?.productionWarehouseId) return false;
    return Boolean(
      warehouseOptions.find((w) => String(w.value) === String(order.productionWarehouseId))?.binManaged,
    );
  }, [warehouseOptions, order?.productionWarehouseId]);

  const filteredLocations = useMemo(() => {
    if (!order?.productionWarehouseId) return [];
    return locationOptions.filter(
      (loc) => !loc.warehouseId || String(loc.warehouseId) === String(order.productionWarehouseId),
    );
  }, [locationOptions, order?.productionWarehouseId]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!order) return;

    try {
      setSaving(true);
      setErrorMessage("");

      if (isBinManagedWarehouse) {
        if (!sourceLocationId) {
          throw new Error("Raw Material Bin / Location is required for bin-managed production warehouse.");
        }
        if (!destinationLocationId) {
          throw new Error("Finished Goods Bin / Location is required for bin-managed production warehouse.");
        }
      }

      if (order.isSerialManaged) {
        if (parsedSerials.length !== expectedSerialCount) {
          throw new Error(
            `This Finished Good is Serial-Managed. Please provide ${expectedSerialCount} serial number(s) matching the Accepted Quantity (currently entered: ${parsedSerials.length}).`,
          );
        }
        const uniqueSerials = new Set(parsedSerials);
        if (uniqueSerials.size !== parsedSerials.length) {
          throw new Error("Duplicate serial numbers detected. Each unit must have a unique serial number.");
        }
      }

      if (order.isBatchManaged && !batchNo.trim()) {
        throw new Error("This Finished Good is Batch-Managed. Please enter a Batch Number.");
      }

      await completeProductionOrder(order.id, producedQty, {
        rejectedQty,
        qcInspectorId: qcInspectorId || null,
        qcNotes,
        serialNumbers: parsedSerials,
        batchNo: batchNo.trim() || undefined,
        sourceLocationId: sourceLocationId || null,
        destinationLocationId: destinationLocationId || null,
      });

      router.push("/manufacturing/production");
      router.refresh();
    } catch (error) {
      console.error("Failed to complete production:", error);
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Failed to complete production.",
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 p-10 font-sans">
        <div className="py-5">
          <div className="z-50 h-1 w-full overflow-hidden bg-gray-200">
            <div className="h-full animate-linear-loading bg-blue-100" />
          </div>
          <div className="animate-pulse py-20 text-center text-sm text-slate-400">
            Loading Production Completion...
          </div>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="min-h-screen bg-slate-50 px-10 pb-36 font-sans"
    >
      <div className="sticky left-0 right-0 top-0 z-10 mx-auto flex items-center justify-between bg-slate-50 py-10">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-indigo-600 p-2 text-white">
            <Factory size={24} />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              Complete Production
            </h1>
            <p className="text-xs font-medium text-slate-500">
              Record produced quantity for the selected Manufacturing Order
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.push("/manufacturing/production")}
            className="flex items-center gap-2 rounded-lg px-5 py-2 text-xs font-bold uppercase text-slate-500 transition-colors hover:bg-slate-200"
          >
            <Undo2 size={16} /> Back
          </button>

          {!loadFailed && order && (
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2 text-xs font-bold uppercase text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <CheckCircle2 size={16} />
              {saving ? "Completing..." : "Complete Production"}
            </button>
          )}
        </div>
      </div>

      <div className="mx-auto max-w-4xl space-y-6">
        {errorMessage && (
          <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
            <div className="flex items-center justify-between gap-4">
              <span>{errorMessage}</span>
              {loadFailed && (
                <button
                  type="button"
                  onClick={() => setReloadKey((value) => value + 1)}
                  className="shrink-0 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-bold uppercase text-red-600 hover:bg-red-50"
                >
                  Retry
                </button>
              )}
            </div>
          </div>
        )}

        {order && (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
            <h3 className="mb-6 text-sm font-bold uppercase tracking-tight text-indigo-900">
              Production Details
            </h3>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <Field label="Order No" value={displayValue(order.orderNo)} disabled />
              <Field label="Order Date" value={displayValue(order.orderDate)} disabled />
              <Field
                label="Finished Good / SFG"
                value={
                  order.finishedGoodName
                    ? `${order.finishedGoodName}${order.finishedGoodSku ? ` (${order.finishedGoodSku})` : ""}`
                    : "Product name unavailable"
                }
                disabled
              />
              <Field
                label="Bill of Materials"
                value={
                  order.bomLabel
                    ? `${order.bomLabel}${order.bomCode ? ` (${order.bomCode})` : ""}`
                    : "BOM name unavailable"
                }
                disabled
              />
              <Field
                label="Production Warehouse"
                value={
                  order.productionWarehouseName
                    ? `${order.productionWarehouseName}${order.productionWarehouseCode ? ` (${order.productionWarehouseCode})` : ""}`
                    : "Warehouse name unavailable"
                }
                disabled
              />
              <Field label="Status" value={displayValue(order.status)} disabled />
              <Field
                label="Planned Quantity"
                value={displayValue(order.plannedQuantity)}
                disabled
              />
              <Field
                label="Already Produced"
                value={displayValue(order.producedQuantity ?? 0)}
                disabled
              />
              <Field
                label="Remaining Quantity"
                value={displayValue(remainingQuantity)}
                disabled
              />
              <Field
                label="QC Status"
                value={displayValue((order.qcStatus || "PENDING").replace(/_/g, " "))}
                disabled
              />
              <Field
                label="Accepted / Good Quantity (Received to Stock)"
                type="number"
                value={producedQty}
                required
                min="0.000001"
                step="any"
                disabled={saving}
                onChange={setProducedQty}
              />
              <Field
                label="Rejected / Scrap Quantity"
                type="number"
                value={rejectedQty}
                min="0"
                step="any"
                disabled={saving}
                onChange={setRejectedQty}
              />

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                  Raw Material Bin / Location {isBinManagedWarehouse && <span className="text-red-500">*</span>}
                </label>
                <select
                  disabled={saving}
                  required={isBinManagedWarehouse}
                  value={sourceLocationId}
                  onChange={(e) => setSourceLocationId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 disabled:bg-slate-50"
                >
                  <option value="">Select Bin / Location...</option>
                  {filteredLocations.map((loc) => (
                    <option key={loc.value} value={loc.value}>
                      {loc.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                  Finished Goods Bin / Location {isBinManagedWarehouse && <span className="text-red-500">*</span>}
                </label>
                <select
                  disabled={saving}
                  required={isBinManagedWarehouse}
                  value={destinationLocationId}
                  onChange={(e) => setDestinationLocationId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 disabled:bg-slate-50"
                >
                  <option value="">Select Bin / Location...</option>
                  {filteredLocations.map((loc) => (
                    <option key={loc.value} value={loc.value}>
                      {loc.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-8 border-t border-slate-100 pt-6">
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-bold uppercase tracking-tight text-indigo-900">
                  <Barcode size={16} />
                  Serial & Batch Tracking
                  {order.isSerialManaged && (
                    <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-bold text-indigo-700">
                      Serial Managed
                    </span>
                  )}
                  {order.isBatchManaged && (
                    <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold text-amber-700">
                      Batch Managed
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  disabled={saving || expectedSerialCount <= 0}
                  onClick={handleAutoGenerateSerials}
                  className="flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700 transition-colors hover:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Sparkles size={14} />
                  Auto-Generate ({expectedSerialCount}) Serials
                </button>
              </div>

              <div className="grid grid-cols-1 gap-6">
                {order.isBatchManaged && (
                  <Field
                    label="Batch Number"
                    value={batchNo}
                    required={Boolean(order.isBatchManaged)}
                    disabled={saving}
                    onChange={setBatchNo}
                  />
                )}

                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label className="block text-xs font-bold uppercase text-slate-500">
                      Serial Numbers (One per line or comma-separated){" "}
                      {order.isSerialManaged && <span className="text-red-500">*</span>}
                    </label>
                    <span
                      className={`text-xs font-semibold ${
                        order.isSerialManaged && parsedSerials.length !== expectedSerialCount
                          ? "text-amber-600"
                          : "text-slate-500"
                      }`}
                    >
                      Entered: {parsedSerials.length} / {expectedSerialCount} unit(s)
                    </span>
                  </div>
                  <textarea
                    rows={4}
                    disabled={saving}
                    required={Boolean(order.isSerialManaged)}
                    value={serialNumbersText}
                    onChange={(e) => setSerialNumbersText(e.target.value)}
                    placeholder={
                      expectedSerialCount > 0
                        ? `Enter ${expectedSerialCount} serial number(s), one per line or comma-separated, or click Auto-Generate...`
                        : "Enter serial numbers..."
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 font-mono text-xs outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 disabled:bg-slate-50"
                  />
                </div>
              </div>
            </div>

            <div className="mt-8 border-t border-slate-100 pt-6">
              <div className="mb-4 flex items-center gap-2 text-sm font-bold uppercase tracking-tight text-indigo-900">
                <ShieldCheck size={16} />
                Quality Control Sign-off
              </div>
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                    QC Inspector
                  </label>
                  <select
                    disabled={saving}
                    value={qcInspectorId}
                    onChange={(e) => setQcInspectorId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 disabled:bg-slate-50"
                  >
                    <option value="">Select Inspector</option>
                    {inspectors.map((ins) => (
                      <option key={ins.value} value={ins.value}>
                        {ins.label}
                      </option>
                    ))}
                  </select>
                </div>
                <Field
                  label="QC Notes / Remarks"
                  value={qcNotes}
                  disabled={saving}
                  onChange={setQcNotes}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </form>
  );
}

type FieldProps = {
  label: string;
  value: string;
  onChange?: (value: string) => void;
  type?: "text" | "date" | "number";
  disabled?: boolean;
  required?: boolean;
  min?: string;
  step?: string;
};

function Field({
  label,
  value,
  onChange,
  type = "text",
  disabled = false,
  required = false,
  min,
  step,
}: FieldProps) {
  return (
    <div>
      <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      <input
        type={type}
        disabled={disabled}
        required={required}
        min={min}
        step={step}
        value={value || ""}
        onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
          onChange?.(event.target.value)
        }
        className="w-full rounded-xl border border-slate-200 px-4 py-2 text-sm outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500"
      />
    </div>
  );
}
