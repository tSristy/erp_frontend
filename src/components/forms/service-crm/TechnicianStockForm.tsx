"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeftRight,
  Boxes,
  Loader2,
  Plus,
  Save,
  Trash2,
  Undo2,
  UserCheck,
} from "lucide-react";
import SearchableSelect from "@/components/ui/SearchableSelect";
import { fetchEmployeeOptions } from "@/services/hr/employee-service";
import { fetchWarehouseOptions } from "@/services/inventory/warehouse-service";
import { fetchLocationOptions } from "@/services/organizations/location-service";
import type { InventorySelectOption } from "@/types/inventory/inventory";
import { fetchProductOptions, getProductById } from "@/services/inventory/product-service";
import { fetchStockBalance } from "@/services/inventory/stock-transfer-service";
import {
  calculateTechnicianStockBalances,
  createTechnicianStockMovement,
  detectFieldTechnicianWarehouseId,
} from "@/services/service-crm/technician-stock-service";
import type {
  TechnicianMovementType,
  TechnicianStockBalanceItem,
  TechnicianStockMovementFormData,
} from "@/types/service-crm/technician-stock";

const inputClasses =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";
const labelClasses =
  "mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500";

type SelectOption = {
  value: string;
  label: string;
  meta?: string;
  sku?: string;
};

function formatVariantOptions(
  variants: Array<{ id?: string | number; sku?: string; attributesJson?: unknown }>,
): SelectOption[] {
  return (variants || []).map((v) => {
    let attrLabel = "";
    try {
      if (v.attributesJson) {
        const parsed =
          typeof v.attributesJson === "string"
            ? JSON.parse(v.attributesJson)
            : v.attributesJson;
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          attrLabel = Object.entries(parsed)
            .filter(([, val]) => val !== null && val !== undefined && val !== "")
            .map(([k, val]) => `${k}: ${val}`)
            .join(", ");
        } else if (parsed && typeof parsed !== "object" && String(parsed) !== "null") {
          attrLabel = String(parsed);
        }
      }
    } catch {
      if (v.attributesJson && v.attributesJson !== "null") {
        attrLabel = String(v.attributesJson);
      }
    }
    const label = attrLabel ? `${v.sku || v.id} (${attrLabel})` : v.sku || String(v.id);
    return {
      value: String(v.id),
      label,
      sku: v.sku || "",
    };
  });
}

export default function TechnicianStockForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialType =
    searchParams.get("type") === "KIT_RETURN" ? "KIT_RETURN" : "KIT_ISSUE";
  const initialTechId = searchParams.get("technicianId") || "";
  const initialProductId = searchParams.get("productId") || "";
  const initialVariantId = searchParams.get("variantId") || "";

  const [formData, setFormData] = useState<TechnicianStockMovementFormData>({
    movementDate: new Date().toISOString().split("T")[0],
    movementType: initialType,
    technicianId: initialTechId,
    mainWarehouseId: "",
    fieldWarehouseId: "",
    mainLocationId: "",
    fieldLocationId: "",
    remarks: "",
    lines: [
      {
        id: 1,
        productId: initialProductId,
        variantId: initialVariantId,
        quantity: "1",
        unitCost: "0",
      },
    ],
  });

  const [employeeOptions, setEmployeeOptions] = useState<SelectOption[]>([]);
  const [warehouseOptions, setWarehouseOptions] = useState<InventorySelectOption[]>([]);
  const [locationOptions, setLocationOptions] = useState<InventorySelectOption[]>([]);
  const [productOptions, setProductOptions] = useState<SelectOption[]>([]);
  const [variantsMap, setVariantsMap] = useState<Record<string, SelectOption[]>>({});
  const [techBalances, setTechBalances] = useState<TechnicianStockBalanceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const loadVariantsForProduct = async (productId: string): Promise<SelectOption[]> => {
    if (!productId) return [];
    if (variantsMap[productId]) return variantsMap[productId];
    try {
      const prod = await getProductById(productId);
      const opts =
        prod?.variants && prod.variants.length > 0
          ? formatVariantOptions(prod.variants)
          : [];
      setVariantsMap((prev) => ({ ...prev, [productId]: opts }));
      return opts;
    } catch (err) {
      console.error("Failed to load variants for product", productId, err);
      return [];
    }
  };

  useEffect(() => {
    let cancelled = false;

    async function init() {
      try {
        setLoading(true);
        const [employees, warehouses, locations, products] = await Promise.all([
          fetchEmployeeOptions().catch(() => []),
          fetchWarehouseOptions().catch(() => []),
          fetchLocationOptions().catch(() => []),
          fetchProductOptions().catch(() => []),
        ]);

        if (cancelled) return;

        setEmployeeOptions(employees);
        setWarehouseOptions(warehouses);
        setLocationOptions(locations);
        setProductOptions(products);

        const detectedFieldWh = detectFieldTechnicianWarehouseId(warehouses);
        const defaultMainWh =
          warehouses.find((w) => String(w.value) !== String(detectedFieldWh))?.value || "";

        setFormData((prev) => ({
          ...prev,
          fieldWarehouseId: prev.fieldWarehouseId || detectedFieldWh,
          mainWarehouseId: prev.mainWarehouseId || defaultMainWh,
        }));

        if (initialProductId) {
          void loadVariantsForProduct(initialProductId);
        }

        const empMap = Object.fromEntries(employees.map((e) => [String(e.value), e.label]));
        const whMap = Object.fromEntries(warehouses.map((w) => [String(w.value), w.label]));
        const prodMap = Object.fromEntries(products.map((p) => [String(p.value), p.label]));

        const ledger = await calculateTechnicianStockBalances({
          employeeMap: empMap,
          warehouseMap: whMap,
          productMap: prodMap,
        });

        if (!cancelled) {
          setTechBalances(ledger.balances);
        }
      } catch (err) {
        console.error("Failed to initialize technician stock form:", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void init();
    return () => {
      cancelled = true;
    };
  }, [initialProductId]);

  const currentTechnicianStock = useMemo(() => {
    if (!formData.technicianId) return [];
    return techBalances.filter(
      (b) =>
        String(b.technicianId) === String(formData.technicianId) &&
        b.inHandQuantity > 0,
    );
  }, [formData.technicianId, techBalances]);

  const handleAddLine = () => {
    setFormData((prev) => ({
      ...prev,
      lines: [
        ...prev.lines,
        {
          id: Date.now() + prev.lines.length,
          productId: "",
          variantId: "",
          quantity: "1",
          unitCost: "0",
        },
      ],
    }));
  };

  const handleRemoveLine = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      lines: prev.lines.filter((_, idx) => idx !== index),
    }));
  };

  const handleLineProductChange = async (index: number, productId: string) => {
    setFormData((prev) => {
      const nextLines = [...prev.lines];
      nextLines[index] = {
        ...nextLines[index],
        productId,
        variantId: "",
      };
      return { ...prev, lines: nextLines };
    });

    if (productId) {
      void loadVariantsForProduct(productId);
      const sourceWh =
        formData.movementType === "KIT_ISSUE"
          ? formData.mainWarehouseId
          : formData.fieldWarehouseId;
      if (sourceWh) {
        const balance = await fetchStockBalance(productId, sourceWh).catch(() => null);
        if (balance?.averageCost != null) {
          setFormData((prev) => {
            const nextLines = [...prev.lines];
            if (nextLines[index] && String(nextLines[index].productId) === String(productId)) {
              nextLines[index] = {
                ...nextLines[index],
                unitCost: String(balance.averageCost ?? 0),
              };
            }
            return { ...prev, lines: nextLines };
          });
        }
      }
    }
  };

  const handleLineChange = (
    index: number,
    field: "variantId" | "quantity" | "unitCost",
    value: string,
  ) => {
    setFormData((prev) => {
      const nextLines = [...prev.lines];
      nextLines[index] = {
        ...nextLines[index],
        [field]: value,
      };
      return { ...prev, lines: nextLines };
    });
  };

  const isMainBinManaged = useMemo(
    () =>
      Boolean(
        warehouseOptions.find((w) => String(w.value) === String(formData.mainWarehouseId))?.binManaged,
      ),
    [warehouseOptions, formData.mainWarehouseId],
  );
  const isFieldBinManaged = useMemo(
    () =>
      Boolean(
        warehouseOptions.find((w) => String(w.value) === String(formData.fieldWarehouseId))?.binManaged,
      ),
    [warehouseOptions, formData.fieldWarehouseId],
  );
  const mainLocationOptions = useMemo(
    () =>
      locationOptions.filter(
        (loc) =>
          formData.mainWarehouseId &&
          (!loc.warehouseId || String(loc.warehouseId) === String(formData.mainWarehouseId)),
      ),
    [locationOptions, formData.mainWarehouseId],
  );
  const fieldLocationOptions = useMemo(
    () =>
      locationOptions.filter(
        (loc) =>
          formData.fieldWarehouseId &&
          (!loc.warehouseId || String(loc.warehouseId) === String(formData.fieldWarehouseId)),
      ),
    [locationOptions, formData.fieldWarehouseId],
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (isMainBinManaged && !formData.mainLocationId) {
      setError("Main Store Bin / Location is required for this bin-managed warehouse.");
      return;
    }
    if (isFieldBinManaged && !formData.fieldLocationId) {
      setError("Field Technician Bin / Location is required for this bin-managed warehouse.");
      return;
    }

    try {
      setSubmitting(true);

      const empMap = Object.fromEntries(
        employeeOptions.map((o) => [String(o.value), o.label]),
      );
      const whMap = Object.fromEntries(
        warehouseOptions.map((o) => [String(o.value), o.label]),
      );
      const prodMap = Object.fromEntries(
        productOptions.map((o) => [String(o.value), o.label]),
      );
      const varMap: Record<string, string> = {};
      Object.values(variantsMap).forEach((list) => {
        list.forEach((v) => {
          varMap[String(v.value)] = v.label;
        });
      });

      await createTechnicianStockMovement(formData, {
        technicianName: empMap[formData.technicianId],
        mainWarehouseName: whMap[formData.mainWarehouseId],
        fieldWarehouseName: whMap[formData.fieldWarehouseId],
        productLabels: prodMap,
        variantLabels: varMap,
      });

      router.push("/service-crm/technician-stock");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to record technician stock movement.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const isIssue = formData.movementType === "KIT_ISSUE";

  return (
    <form
      onSubmit={handleSubmit}
      className="min-h-screen bg-white px-10 pb-36 font-sans"
    >
      <div className="sticky left-0 right-0 top-0 z-10 flex items-center justify-between bg-white py-10">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            {isIssue
              ? "Issue / Replenish Spare Parts"
              : "Return Unused Spare Parts"}
          </h1>
          <p className="text-xs font-medium text-slate-500">
            Service CRM · Technician Stock
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.push("/service-crm/technician-stock")}
            className="flex items-center gap-2 rounded-lg px-5 py-2 text-xs font-bold uppercase text-slate-500 transition-all hover:bg-slate-50 hover:cursor-pointer"
          >
            <Undo2 size={16} />
            Discard
          </button>

          <button
            type="submit"
            disabled={submitting || loading}
            className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700 disabled:opacity-60 hover:cursor-pointer"
          >
            {submitting ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Save size={16} />
            )}
            {submitting
              ? "Saving..."
              : isIssue
                ? "Issue Parts"
                : "Return Parts"}
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-20 text-center text-sm text-slate-400">
          Loading...
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            <section className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm">
              <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
                <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
                  <ArrowLeftRight size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                    Movement Details
                  </h3>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div>
                  <label className={labelClasses}>Movement Type *</label>
                  <select
                    value={formData.movementType}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        movementType: e.target.value as TechnicianMovementType,
                      }))
                    }
                    className={inputClasses}
                  >
                    <option value="KIT_ISSUE">
                      Issue / Replenish Kit (Main Store → Field Tech Warehouse)
                    </option>
                    <option value="KIT_RETURN">
                      Return Unused Parts (Field Tech Warehouse → Main Store)
                    </option>
                  </select>
                </div>

                <div>
                  <label className={labelClasses}>Movement Date *</label>
                  <input
                    type="date"
                    required
                    value={formData.movementDate}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        movementDate: e.target.value,
                      }))
                    }
                    className={inputClasses}
                  />
                </div>

                <div className="md:col-span-2">
                  <label className={labelClasses}>Technician (Employee) *</label>
                  <SearchableSelect
                    required
                    placeholder="Select Technician..."
                    options={employeeOptions}
                    value={formData.technicianId}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        technicianId: e.target.value,
                      }))
                    }
                    className={inputClasses}
                  >
                    <option value="">Select Technician...</option>
                    {employeeOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </SearchableSelect>
                </div>

                <div>
                  <label className={labelClasses}>
                    {isIssue
                      ? "From: Main Store Warehouse *"
                      : "To: Main Store Warehouse *"}
                  </label>
                  <SearchableSelect
                    required
                    placeholder="Select Main Store Warehouse..."
                    options={warehouseOptions}
                    value={formData.mainWarehouseId}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        mainWarehouseId: e.target.value,
                        mainLocationId: "",
                      }))
                    }
                    className={inputClasses}
                  >
                    <option value="">Select Main Store Warehouse...</option>
                    {warehouseOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </SearchableSelect>
                </div>

                <div>
                  <label className={labelClasses}>
                    {isIssue
                      ? "To: Field Technician Warehouse *"
                      : "From: Field Technician Warehouse *"}
                  </label>
                  <SearchableSelect
                    required
                    placeholder="Select Field Technician Warehouse..."
                    options={warehouseOptions}
                    value={formData.fieldWarehouseId}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        fieldWarehouseId: e.target.value,
                        fieldLocationId: "",
                      }))
                    }
                    className={inputClasses}
                  >
                    <option value="">Select Field Technician Warehouse...</option>
                    {warehouseOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </SearchableSelect>
                </div>

                <div>
                  <label className={labelClasses}>
                    Main Store Bin / Location {isMainBinManaged && <span className="text-red-500">*</span>}
                  </label>
                  <SearchableSelect
                    required={isMainBinManaged}
                    disabled={!formData.mainWarehouseId}
                    placeholder="Select Main Store Bin..."
                    options={mainLocationOptions}
                    value={formData.mainLocationId || ""}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        mainLocationId: e.target.value,
                      }))
                    }
                    className={inputClasses}
                  >
                    <option value="">Select Main Store Bin...</option>
                    {mainLocationOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </SearchableSelect>
                </div>

                <div>
                  <label className={labelClasses}>
                    Field Warehouse Bin / Location {isFieldBinManaged && <span className="text-red-500">*</span>}
                  </label>
                  <SearchableSelect
                    required={isFieldBinManaged}
                    disabled={!formData.fieldWarehouseId}
                    placeholder="Select Field Warehouse Bin..."
                    options={fieldLocationOptions}
                    value={formData.fieldLocationId || ""}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        fieldLocationId: e.target.value,
                      }))
                    }
                    className={inputClasses}
                  >
                    <option value="">Select Field Warehouse Bin...</option>
                    {fieldLocationOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </SearchableSelect>
                </div>

                <div className="md:col-span-2">
                  <label className={labelClasses}>Remarks</label>
                  <input
                    type="text"
                    value={formData.remarks}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        remarks: e.target.value,
                      }))
                    }
                    placeholder="e.g. AC & Washing Machine weekly spare parts kit load"
                    className={inputClasses}
                  />
                </div>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm">
              <div className="mb-6 flex items-center justify-between border-b border-slate-50 pb-4">
                <div className="flex items-center gap-2">
                  <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
                    <Boxes size={18} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                      Spare Parts Lines
                    </h3>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleAddLine}
                  className="flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-xs font-bold uppercase text-slate-600 transition-all hover:bg-slate-50 hover:cursor-pointer"
                >
                  <Plus size={15} />
                  Add Spare Part
                </button>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-100">
                <table className="w-full min-w-[680px] text-left text-sm">
                  <thead className="border-b border-slate-100 bg-slate-50/70">
                    <tr>
                      <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Spare Part (Product)
                      </th>
                      <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Variant
                      </th>
                      <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Tech In-Hand
                      </th>
                      <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Quantity
                      </th>
                      <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Unit Cost
                      </th>
                      <th className="px-4 py-3" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {formData.lines.map((line, index) => {
                      const inHandMatch = currentTechnicianStock.find(
                        (b) =>
                          String(b.productId) === String(line.productId) &&
                          String(b.variantId || "") === String(line.variantId || ""),
                      );

                      return (
                        <tr key={line.id} className="align-top hover:bg-slate-50/40">
                          <td className="px-4 py-3 min-w-[220px]">
                            <SearchableSelect
                              placeholder="Select Spare Part..."
                              options={productOptions}
                              value={line.productId}
                              onChange={(e) =>
                                void handleLineProductChange(index, e.target.value)
                              }
                              className={inputClasses}
                            >
                              <option value="">Select Spare Part...</option>
                              {productOptions.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.label}
                                </option>
                              ))}
                            </SearchableSelect>
                          </td>

                          <td className="px-4 py-3 min-w-[160px]">
                            {line.productId &&
                            variantsMap[line.productId] &&
                            variantsMap[line.productId].length > 0 ? (
                              <SearchableSelect
                                placeholder="Select Variant..."
                                options={variantsMap[line.productId]}
                                value={line.variantId}
                                onChange={(e) =>
                                  handleLineChange(index, "variantId", e.target.value)
                                }
                                className={inputClasses}
                              >
                                <option value="">Select Variant...</option>
                                {variantsMap[line.productId].map((opt) => (
                                  <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                  </option>
                                ))}
                              </SearchableSelect>
                            ) : (
                              <span className="inline-block rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 text-xs italic text-slate-400">
                                Standard
                              </span>
                            )}
                          </td>

                          <td className="px-4 py-3 min-w-[110px]">
                            <span className="inline-flex items-center rounded-lg bg-slate-100 px-3 py-2 font-mono text-xs font-bold text-slate-700">
                              {inHandMatch ? `${inHandMatch.inHandQuantity} pcs` : "0 pcs"}
                            </span>
                          </td>

                          <td className="px-4 py-3 min-w-[110px]">
                            <input
                              type="number"
                              min="1"
                              max={
                                !isIssue && inHandMatch
                                  ? inHandMatch.inHandQuantity
                                  : undefined
                              }
                              value={line.quantity}
                              onChange={(e) =>
                                handleLineChange(index, "quantity", e.target.value)
                              }
                              className={inputClasses}
                            />
                          </td>

                          <td className="px-4 py-3 min-w-[120px]">
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={line.unitCost}
                              onChange={(e) =>
                                handleLineChange(index, "unitCost", e.target.value)
                              }
                              className={inputClasses}
                            />
                          </td>

                          <td className="px-4 py-3 text-right">
                            {formData.lines.length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleRemoveLine(index)}
                                className="erp-delete-icon-button"
                                title="Remove line"
                              >
                                <Trash2 size={16} />
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          <aside className="space-y-6 lg:col-span-4">
            <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
              <div className="mb-3 flex items-center gap-2">
                <UserCheck size={18} className="text-emerald-600" />
                <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                  Technician In-Hand Stock
                </h3>
              </div>

              {!formData.technicianId ? (
                <p className="text-xs text-slate-400">
                  Select a technician.
                </p>
              ) : currentTechnicianStock.length === 0 ? (
                <p className="text-xs text-slate-400">
                  No stock in hand.
                </p>
              ) : (
                <div className="space-y-2">
                  {currentTechnicianStock.map((item) => (
                    <div
                      key={item.key}
                      className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-slate-800">{item.productName}</p>
                        <p className="text-[11px] text-slate-500">{item.variantLabel}</p>
                      </div>
                      <span className="rounded-lg bg-emerald-50 px-2.5 py-1 font-mono font-bold text-emerald-700">
                        {item.inHandQuantity} pcs
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </aside>
        </div>
      )}
    </form>
  );
}
