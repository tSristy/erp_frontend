"use client";
import SearchableSelect from "@/components/ui/SearchableSelect";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Factory, Save, Undo2 } from "lucide-react";
import type { InventorySelectOption } from "@/types/inventory/inventory";
import type { ManufacturingBomOption, ManufacturingOrderFormData } from "@/types/production/manufacturing-order";
import { buildManufacturingOrderPayload, createEmptyManufacturingOrderFormData, createManufacturingOrder, fetchManufacturingOrderDependencies, getManufacturingOrderById, updateManufacturingOrder } from "@/services/production/manufacturing-order-service"; type ManageMode = "create" | "edit" | "view";

type OrdersFormProps = {
  mode?: ManageMode;
  id?: string | null;
};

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
      label: label || `Record #${value}`,
      meta,
    },
  ];
}

function includeSelectedBomOption(
  options: ManufacturingBomOption[],
  formData: ManufacturingOrderFormData,
) {
  if (!formData.bomId || options.some((option) => option.value === formData.bomId)) {
    return options;
  }

  return [
    ...options,
    {
      value: formData.bomId,
      label: formData.bomLabel || "BOM name unavailable",
      meta: formData.bomCode || `BOM ID ${formData.bomId}`,
      bomCode: formData.bomCode || `BOM ID ${formData.bomId}`,
      finishedGoodId: formData.finishedGoodId,
      finishedGoodName: formData.finishedGoodName,
      finishedGoodSku: formData.finishedGoodSku,
    },
  ];
}

export default function OrdersForm({ mode = "create", id = null }: OrdersFormProps) {
  const router = useRouter();
  const [formData, setFormData] = useState<ManufacturingOrderFormData>(
    createEmptyManufacturingOrderFormData,
  );
  const [finishedGoodOptions, setFinishedGoodOptions] = useState<InventorySelectOption[]>([]);
  const [bomOptions, setBomOptions] = useState<ManufacturingBomOption[]>([]);
  const [warehouseOptions, setWarehouseOptions] = useState<InventorySelectOption[]>([]);
  const [locationOptions, setLocationOptions] = useState<InventorySelectOption[]>([]);
  const [routingOptions, setRoutingOptions] = useState<InventorySelectOption[]>([]);
  const [loading, setLoading] = useState(true);
  const isLockedNonPlanned =
    mode === "edit" &&
    !loading &&
    Boolean(formData.status) &&
    String(formData.status).toUpperCase() !== "PLANNED";
  const isViewMode = mode === "view" || isLockedNonPlanned;
  const isEditMode = mode === "edit" && !isLockedNonPlanned;
  const [saving, setSaving] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const pageTitle = useMemo(() => {
    if (isViewMode) return "View Manufacturing Order";
    if (isEditMode) return "Edit Manufacturing Order";
    return "Create Manufacturing Order";
  }, [isEditMode, isViewMode]);

  useEffect(() => {
    let cancelled = false;

    async function loadForm() {
      try {
        setLoading(true);
        setLoadFailed(false);
        setErrorMessage("");

        const orderRequest =
          id && (mode === "edit" || mode === "view")
            ? getManufacturingOrderById(id)
            : Promise.resolve(createEmptyManufacturingOrderFormData());

        const [dependencies, order] = await Promise.all([
          fetchManufacturingOrderDependencies(),
          orderRequest,
        ]);

        if (cancelled) return;

        setFinishedGoodOptions(dependencies.finishedGoods);
        setBomOptions(dependencies.boms);
        setWarehouseOptions(dependencies.warehouses);
        setLocationOptions(dependencies.locations || []);
        setRoutingOptions(dependencies.routings || []);
        setFormData(order);
      } catch (error) {
        console.error("Failed to load Manufacturing Order form:", error);

        if (!cancelled) {
          setLoadFailed(true);
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Failed to load Manufacturing Order data.",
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
  }, [id, mode, reloadKey]);

  const displayedFinishedGoods = useMemo(
    () =>
      includeSelectedOption(
        finishedGoodOptions,
        formData.finishedGoodId,
        formData.finishedGoodName || `Product #${formData.finishedGoodId}`,
        formData.finishedGoodSku,
      ),
    [finishedGoodOptions, formData.finishedGoodId, formData.finishedGoodName, formData.finishedGoodSku],
  );

  const allDisplayedBoms = useMemo(
    () => includeSelectedBomOption(bomOptions, formData),
    [bomOptions, formData],
  );

  const displayedBoms = useMemo(() => {
    if (!formData.finishedGoodId) return allDisplayedBoms;

    const filtered = allDisplayedBoms.filter(
      (option) =>
        !option.finishedGoodId || option.finishedGoodId === formData.finishedGoodId,
    );

    if (
      formData.bomId &&
      !filtered.some((option) => option.value === formData.bomId)
    ) {
      const selected = allDisplayedBoms.find((option) => option.value === formData.bomId);
      return selected ? [...filtered, selected] : filtered;
    }

    return filtered;
  }, [allDisplayedBoms, formData.bomId, formData.finishedGoodId]);

  const displayedWarehouses = useMemo(
    () =>
      includeSelectedOption(
        warehouseOptions,
        formData.productionWarehouseId,
        formData.productionWarehouseName || `Warehouse #${formData.productionWarehouseId}`,
        formData.productionWarehouseCode,
      ),
    [
      warehouseOptions,
      formData.productionWarehouseId,
      formData.productionWarehouseName,
      formData.productionWarehouseCode,
    ],
  );

  const selectedWarehouseOption = useMemo(
    () => warehouseOptions.find((w) => String(w.value) === String(formData.productionWarehouseId)),
    [warehouseOptions, formData.productionWarehouseId],
  );
  const isBinManagedWarehouse = Boolean(selectedWarehouseOption?.binManaged);

  const filteredLocationOptions = useMemo(() => {
    if (!formData.productionWarehouseId) return [];
    return locationOptions.filter(
      (loc) => !loc.warehouseId || String(loc.warehouseId) === String(formData.productionWarehouseId),
    );
  }, [locationOptions, formData.productionWarehouseId]);

  const displayedSourceLocations = useMemo(
    () =>
      includeSelectedOption(
        filteredLocationOptions,
        formData.sourceLocationId || "",
        formData.sourceLocationName || formData.sourceLocationCode || `Location #${formData.sourceLocationId}`,
        formData.sourceLocationCode,
      ),
    [filteredLocationOptions, formData.sourceLocationId, formData.sourceLocationName, formData.sourceLocationCode],
  );

  const displayedDestinationLocations = useMemo(
    () =>
      includeSelectedOption(
        filteredLocationOptions,
        formData.destinationLocationId || "",
        formData.destinationLocationName || formData.destinationLocationCode || `Location #${formData.destinationLocationId}`,
        formData.destinationLocationCode,
      ),
    [filteredLocationOptions, formData.destinationLocationId, formData.destinationLocationName, formData.destinationLocationCode],
  );

  const updateForm = <K extends keyof ManufacturingOrderFormData>(
    key: K,
    value: ManufacturingOrderFormData[K],
  ) => {
    setFormData((previous) => ({ ...previous, [key]: value }));
  };

  const handleFinishedGoodChange = (finishedGoodId: string) => {
    setFormData((previous) => {
      const selectedBom = bomOptions.find((option) => option.value === previous.bomId);
      const shouldClearBom =
        Boolean(previous.bomId) &&
        Boolean(selectedBom?.finishedGoodId) &&
        selectedBom?.finishedGoodId !== finishedGoodId;

      return {
        ...previous,
        finishedGoodId,
        bomId: shouldClearBom ? "" : previous.bomId,
        bomLabel: shouldClearBom ? "" : previous.bomLabel,
        bomCode: shouldClearBom ? "" : previous.bomCode,
      };
    });
  };

  const handleBomChange = (bomId: string) => {
    const selectedBom = bomOptions.find((option) => option.value === bomId);

    setFormData((previous) => ({
      ...previous,
      bomId,
      bomLabel: selectedBom?.label || "",
      bomCode: selectedBom?.bomCode || "",
      finishedGoodId: selectedBom?.finishedGoodId || previous.finishedGoodId,
      finishedGoodName: selectedBom?.finishedGoodName || previous.finishedGoodName,
      finishedGoodSku: selectedBom?.finishedGoodSku || previous.finishedGoodSku,
    }));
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

      const selectedBom = allDisplayedBoms.find(
        (option) => option.value === formData.bomId,
      );

      if (
        selectedBom?.finishedGoodId &&
        selectedBom.finishedGoodId !== formData.finishedGoodId
      ) {
        throw new Error(
          "The selected BOM belongs to a different Finished Good. Select the matching Finished Good or BOM.",
        );
      }

      if (isBinManagedWarehouse) {
        if (!formData.sourceLocationId) {
          throw new Error("Raw Material Bin / Location is required for bin-managed production warehouse.");
        }
        if (!formData.destinationLocationId) {
          throw new Error("Finished Goods Bin / Location is required for bin-managed production warehouse.");
        }
      }

      const payload = buildManufacturingOrderPayload(formData);

      if (isEditMode && id) {
        await updateManufacturingOrder(id, payload);
      } else {
        await createManufacturingOrder(payload);
      }

      router.push("/manufacturing/orders");
      router.refresh();
    } catch (error) {
      console.error(
        isEditMode
          ? "Failed to update Manufacturing Order:"
          : "Failed to create Manufacturing Order:",
        error,
      );
      setErrorMessage(
        error instanceof Error
          ? error.message
          : isEditMode
            ? "Failed to update Manufacturing Order."
            : "Failed to create Manufacturing Order.",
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
            Loading Manufacturing Order...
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
              {pageTitle}
            </h1>
            <p className="text-xs font-medium text-slate-500">
              Produce finished goods using a backend Bill of Materials
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="flex items-center gap-2 rounded-lg px-5 py-2 text-xs font-bold uppercase text-slate-500 transition-colors hover:bg-slate-200"
          >
            <Undo2 size={16} /> Back
          </button>

          {!isViewMode && (
            <button
              type="submit"
              disabled={saving || loadFailed}
              className="flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2 text-xs font-bold uppercase text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Save size={16} />
              {saving ? "Saving..." : isEditMode ? "Update Order" : "Save Order"}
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

        {!loadFailed && !finishedGoodOptions.length && (
          <div className="rounded-xl border border-amber-100 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-700">
            Product API returned no FINISHED_GOOD records with valid backend IDs.
          </div>
        )}

        {!loadFailed && !bomOptions.length && (
          <div className="rounded-xl border border-amber-100 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-700">
            Bill of Materials API returned no BOM records. Create and test a BOM before creating a Manufacturing Order.
          </div>
        )}

        {!loadFailed && !warehouseOptions.length && (
          <div className="rounded-xl border border-amber-100 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-700">
            Warehouse API returned no warehouse records with valid backend IDs.
          </div>
        )}

        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <h3 className="mb-6 text-sm font-bold uppercase tracking-tight text-indigo-900">
            Production Details
          </h3>

          <fieldset disabled={isViewMode || saving || loadFailed}>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <Field
                label="Order No"
                value={formData.orderNo}
                required
                onChange={(value) => updateForm("orderNo", value)}
              />

              <Field
                label="Order Date"
                type="date"
                value={formData.orderDate}
                required
                onChange={(value) => updateForm("orderDate", value)}
              />

              <SelectField
                label="Bill of Materials"
                value={formData.bomId}
                searchable
                options={displayedBoms}
                required
                onChange={handleBomChange}
              />

              <SelectField
                label="Finished Good / SFG"
                value={formData.finishedGoodId}
                searchable
                options={displayedFinishedGoods}
                required
                onChange={handleFinishedGoodChange}
              />

              

              <SelectField
                label="Production Warehouse"
                value={formData.productionWarehouseId}
                searchable
                options={displayedWarehouses}
                required
                onChange={(value) =>
                  setFormData((previous) => ({
                    ...previous,
                    productionWarehouseId: value,
                    sourceLocationId: "",
                    destinationLocationId: "",
                  }))
                }
              />

              <SelectField
                label="Raw Material Bin / Location"
                value={formData.sourceLocationId || ""}
                searchable
                options={displayedSourceLocations}
                required={isBinManagedWarehouse}
                onChange={(value) => updateForm("sourceLocationId", value)}
              />

              <SelectField
                label="Finished Goods Bin / Location"
                value={formData.destinationLocationId || ""}
                searchable
                options={displayedDestinationLocations}
                required={isBinManagedWarehouse}
                onChange={(value) => updateForm("destinationLocationId", value)}
              />

              <Field
                label="Planned Quantity"
                type="number"
                value={formData.plannedQuantity}
                required
                min="0.000001"
                step="any"
                onChange={(value) => updateForm("plannedQuantity", value)}
              />

              <Field
                label="Status"
                value={formData.status}
                disabled
                onChange={() => undefined}
              />

              <SelectField
                label="Routing"
                value={formData.routingId || ""}
                options={[{ value: "", label: "No Routing (Basic Assembly)" }, ...routingOptions]}
                onChange={(value) => updateForm("routingId", value)}
              />

              <Field
                label="Produced Quantity"
                type="number"
                value={formData.producedQuantity}
                disabled
                onChange={() => undefined}
              />
            </div>
          </fieldset>
        </div>

        {formData.status === "COMPLETED" && (
          <div className="flex items-start gap-4 rounded-2xl border border-green-200 bg-green-50 p-6 shadow-sm">
            <div className="mt-1 font-bold text-green-600">✔</div>
            <div>
              <h4 className="text-sm font-bold text-green-900">Production Completed</h4>
              <p className="mt-1 text-xs text-green-800">
                This order has produced {formData.producedQuantity || "0"} unit(s). Completion is handled by the dedicated Production Completion action.
              </p>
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
  onChange: (value: string) => void;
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
        onChange={(event: React.ChangeEvent<HTMLInputElement>) => onChange(event.target.value)}
        className="w-full rounded-xl border border-slate-200 px-4 py-2 text-sm outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500"
      />
    </div>
  );
}

type SelectFieldProps = {
  label: string;
  value: string;
  options: InventorySelectOption[];
  onChange: (value: string) => void;
  required?: boolean;
  searchable?: boolean;
};

function SelectField({
  label,
  value,
  options,
  onChange,
  required = false,

  searchable,
}: SelectFieldProps) {
  return (
    <div>
      <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      {searchable ? (
        <SearchableSelect
          required={required}
          value={value || ""}
          onChange={(event: React.ChangeEvent<HTMLSelectElement>) => onChange(event.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 disabled:cursor-not-allowed disabled:bg-slate-50"
        >
          <option value="">Select...</option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {optionText(option)}
            </option>
          ))}
        </SearchableSelect>
      ) : (
        <select
          required={required}
          value={value || ""}
          onChange={(event: React.ChangeEvent<HTMLSelectElement>) => onChange(event.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 disabled:cursor-not-allowed disabled:bg-slate-50"
        >
          <option value="">Select...</option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {optionText(option)}
            </option>
          ))}
        </select>
      )}
    </div>
  );
}
