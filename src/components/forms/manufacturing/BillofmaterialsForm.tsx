"use client";
import SearchableSelect from "@/components/ui/SearchableSelect";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Plus, Save, Trash2 } from "lucide-react";
import type { InventorySelectOption } from "@/types/inventory/inventory";
import type { BillOfMaterialFormData, BomItemFormData } from "@/types/production/bill-of-material";
import { buildBillOfMaterialPayload, createBillOfMaterial, createEmptyBomItem, emptyBillOfMaterialFormData, fetchFinishedGoodOptions, fetchRawMaterialOptions, getBillOfMaterialById, updateBillOfMaterial } from "@/services/production/bill-of-material-service";
import { fetchRoutingOptions } from "@/services/production/routing-service";

type ManageMode = "create" | "edit" | "view";

type BillOfMaterialsFormProps = {
  mode?: ManageMode;
  id?: string | null;
};

function createInitialFormData(): BillOfMaterialFormData {
  return {
    ...emptyBillOfMaterialFormData,
    items: [createEmptyBomItem()],
  };
}

function optionText(option: InventorySelectOption) {
  return option.meta ? `${option.label} (${option.meta})` : option.label;
}

function includeSelectedOption(
  options: InventorySelectOption[],
  value: string,
  label?: string,
  meta?: string,
) {
  if (!value || options.some((option) => option.value === value)) return options;

  return [
    ...options,
    {
      value,
      label: label || `Product #${value}`,
      meta,
    },
  ];
}

export default function BillofmaterialsForm({
  mode = "create",
  id = null,
}: BillOfMaterialsFormProps) {
  const router = useRouter();
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";
  const [formData, setFormData] = useState<BillOfMaterialFormData>(createInitialFormData);
  const [finishedGoodOptions, setFinishedGoodOptions] = useState<InventorySelectOption[]>([]);
  const [rawMaterialOptions, setRawMaterialOptions] = useState<InventorySelectOption[]>([]);
  const [routingOptions, setRoutingOptions] = useState<InventorySelectOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const pageTitle = useMemo(() => {
    if (isViewMode) return "View Bill of Material";
    if (isEditMode) return "Edit Bill of Material";
    return "Create Bill of Material";
  }, [isEditMode, isViewMode]);

  useEffect(() => {
    let cancelled = false;

    async function loadForm() {
      try {
        setLoading(true);
        setLoadFailed(false);
        setErrorMessage("");

        const bomRequest =
          id && (isEditMode || isViewMode)
            ? getBillOfMaterialById(id)
            : Promise.resolve(createInitialFormData());

        const [finishedGoods, rawMaterials, routings, bom] = await Promise.all([
          fetchFinishedGoodOptions(),
          fetchRawMaterialOptions(),
          fetchRoutingOptions(),
          bomRequest,
        ]);

        if (cancelled) return;

        setFinishedGoodOptions(finishedGoods);
        setRawMaterialOptions(rawMaterials);
        setRoutingOptions(routings);
        setFormData({
          ...bom,
          items: bom.items.length ? bom.items : [],
        });
      } catch (error) {
        console.error("Failed to load Bill of Material form:", error);

        if (!cancelled) {
          setLoadFailed(true);
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Failed to load Bill of Material data.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadForm();

    return () => {
      cancelled = true;
    };
  }, [id, isEditMode, isViewMode, reloadKey]);

  const displayedFinishedGoods = useMemo(
    () =>
      includeSelectedOption(
        finishedGoodOptions,
        formData.finishedGoodId,
        formData.finishedGoodName,
        formData.finishedGoodSku,
      ),
    [finishedGoodOptions, formData.finishedGoodId, formData.finishedGoodName, formData.finishedGoodSku],
  );

  const displayedRawMaterials = useMemo(() => {
    return formData.items.reduce(
      (options, item) =>
        includeSelectedOption(
          options,
          item.rawMaterialId,
          item.rawMaterialName,
          item.rawMaterialSku,
        ),
      rawMaterialOptions,
    );
  }, [formData.items, rawMaterialOptions]);

  const updateForm = <K extends keyof BillOfMaterialFormData>(
    key: K,
    value: BillOfMaterialFormData[K],
  ) => {
    setFormData((previous) => ({ ...previous, [key]: value }));
  };

  const addItem = () => {
    updateForm("items", [...formData.items, createEmptyBomItem()]);
  };

  const removeItem = (clientKey: string) => {
    updateForm(
      "items",
      formData.items.filter((item) => item.clientKey !== clientKey),
    );
  };

  const updateItem = <K extends keyof BomItemFormData>(
    clientKey: string,
    key: K,
    value: BomItemFormData[K],
  ) => {
    updateForm(
      "items",
      formData.items.map((item) =>
        item.clientKey === clientKey ? { ...item, [key]: value } : item,
      ),
    );
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isViewMode) {
      router.back();
      return;
    }

    try {
      setSaving(true);
      setErrorMessage("");

      const payload = buildBillOfMaterialPayload(formData);

      if (isEditMode && id) {
        await updateBillOfMaterial(id, payload);
      } else {
        await createBillOfMaterial(payload);
      }

      router.push("/manufacturing/billofmaterials");
      router.refresh();
    } catch (error) {
      console.error(
        isEditMode
          ? "Failed to update Bill of Material:"
          : "Failed to create Bill of Material:",
        error,
      );
      setErrorMessage(
        error instanceof Error
          ? error.message
          : isEditMode
            ? "Failed to update Bill of Material."
            : "Failed to create Bill of Material.",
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
            Loading Bill of Material...
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="min-h-screen bg-slate-50 p-10 font-sans">
      <div className="mx-auto max-w-5xl rounded-2xl border border-slate-100 bg-white p-8 shadow-sm">
        <div className="mb-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => router.back()}
              className="rounded-full p-2 text-slate-500 transition-colors hover:bg-slate-100"
              aria-label="Go back"
            >
              <ArrowLeft size={20} />
            </button>

            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900">{pageTitle}</h1>
              <p className="text-xs font-medium text-slate-500">
                Manufacturing · Bill of Materials
              </p>
            </div>
          </div>

          {!isViewMode && (
            <button
              type="submit"
              disabled={saving || loadFailed}
              className="flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-bold text-white shadow-md shadow-indigo-600/10 transition-all hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Save size={16} />
              {saving ? "Saving..." : isEditMode ? "Update BOM" : "Save BOM"}
            </button>
          )}
        </div>

        {errorMessage && (
          <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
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

        {!loadFailed && !finishedGoodOptions.length && (
          <div className="mb-6 rounded-xl border border-amber-100 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-700">
            Product API returned no products with product type FINISHED_GOOD. Create or correct the Product master data before saving a BOM.
          </div>
        )}

        {!loadFailed && !rawMaterialOptions.length && (
          <div className="mb-6 rounded-xl border border-amber-100 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-700">
            Product API returned no products with product type RAW_MATERIAL. Create or correct the Product master data before saving a BOM.
          </div>
        )}

        <fieldset disabled={isViewMode || saving || loadFailed}>
          <div className="mb-8 grid grid-cols-1 gap-6 md:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                Finished Good <span className="text-red-500">*</span>
              </label>
              <SearchableSelect
                required
                value={formData.finishedGoodId}
                onChange={(event) => updateForm("finishedGoodId", event.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-900 outline-none transition-all focus:border-indigo-400 disabled:cursor-not-allowed disabled:bg-slate-100"
              >
                <option value="">Select Finished Good</option>
                {displayedFinishedGoods.map((option) => (
                  <option key={option.value} value={option.value}>
                    {optionText(option)}
                  </option>
                ))}
              </SearchableSelect>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                Base Quantity <span className="text-red-500">*</span>
              </label>
              <input
                required
                type="number"
                min="0.000001"
                step="any"
                value={formData.baseQuantity}
                onChange={(event) => updateForm("baseQuantity", event.target.value)}
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium text-slate-900 outline-none transition-all focus:border-indigo-400 disabled:cursor-not-allowed disabled:bg-slate-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                Routing
              </label>
              <SearchableSelect
                value={formData.routingId || ""}
                onChange={(event) => updateForm("routingId", event.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-900 outline-none transition-all focus:border-indigo-400 disabled:cursor-not-allowed disabled:bg-slate-100"
              >
                <option value="">No Routing (Basic Assembly)</option>
                {routingOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </SearchableSelect>
            </div>

            <label className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={formData.active}
                onChange={(event) => updateForm("active", event.target.checked)}
                className="h-5 w-5 rounded border-slate-300 accent-indigo-600"
              />
              <span className="text-sm font-semibold text-slate-700">Active</span>
            </label>
          </div>

          <div className="border-t border-slate-100 pt-8">
            <div className="mb-4 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Raw Materials / Components</h2>
                <p className="text-xs font-medium text-slate-500">
                  Select real RAW_MATERIAL products and define the quantity required for the base quantity.
                </p>
              </div>

              {!isViewMode && (
                <button
                  type="button"
                  onClick={addItem}
                  className="flex shrink-0 items-center gap-2 text-sm font-bold text-indigo-600 hover:text-indigo-800"
                >
                  <Plus size={16} />
                  Add Component
                </button>
              )}
            </div>

            <div className="space-y-4">
              {formData.items.map((item, index) => (
                <div
                  key={item.clientKey}
                  className="grid grid-cols-1 items-end gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 md:grid-cols-[minmax(0,1fr)_9rem_auto]"
                >
                  <div>
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                      Component {index + 1}
                    </label>
                    <SearchableSelect
                      required
                      value={item.rawMaterialId}
                      onChange={(event) =>
                        updateItem(item.clientKey, "rawMaterialId", event.target.value)
                      }
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-400 disabled:cursor-not-allowed disabled:bg-slate-100"
                    >
                      <option value="">Select Raw Material</option>
                      {displayedRawMaterials.map((option) => (
                        <option key={option.value} value={option.value}>
                          {optionText(option)}
                        </option>
                      ))}
                    </SearchableSelect>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                      Quantity
                    </label>
                    <input
                      required
                      type="number"
                      min="0.000001"
                      step="any"
                      value={item.quantity}
                      onChange={(event) =>
                        updateItem(item.clientKey, "quantity", event.target.value)
                      }
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-400 disabled:cursor-not-allowed disabled:bg-slate-100"
                    />
                  </div>

                  {!isViewMode && (
                    <button
                      type="button"
                      onClick={() => removeItem(item.clientKey)}
                      className="erp-delete-icon-button"
                      aria-label={`Remove component ${index + 1}`}
                    >
                      <Trash2 size={18} />
                    </button>
                  )}
                </div>
              ))}

              {!formData.items.length && (
                <div className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-sm text-slate-500">
                  No components added. Add at least one component before saving.
                </div>
              )}
            </div>
          </div>
        </fieldset>
      </div>
    </form>
  );
}
