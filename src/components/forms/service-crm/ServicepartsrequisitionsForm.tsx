"use client";
import SearchableSelect from "@/components/ui/SearchableSelect";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Boxes,
  Loader2,
  Package,
  Plus,
  Save,
  Settings2,
  Trash2,
  Undo2,
  UserCheck,
  Wrench,
} from "lucide-react";
import type {
  ServicePartsRequisitionDetailFormData,
  ServicePartsRequisitionFormData,
} from "@/types/service-crm/service-parts-requisition";
import type { ServiceOrderRecord } from "@/types/service-crm/service-order";
import type { TechnicianStockBalanceItem } from "@/types/service-crm/technician-stock";
import {
  createServicePartsRequisition,
  getServicePartsRequisitionById,
  updateServicePartsRequisition,
} from "@/services/service-crm/service-parts-requisition-service";
import {
  fetchServiceOrderOptions,
  fetchServiceOrders,
} from "@/services/service-crm/service-order-service";
import {
  fetchProductOptions,
  getProductById,
} from "@/services/inventory/product-service";
import { fetchWarehouseOptions } from "@/services/inventory/warehouse-service";
import { fetchLocationOptions } from "@/services/organizations/location-service";
import type { InventorySelectOption } from "@/types/inventory/inventory";
import { fetchEmployeeOptions } from "@/services/hr/employee-service";
import {
  calculateTechnicianStockBalances,
  detectFieldTechnicianWarehouseId,
  getSavedFieldWarehouseId,
} from "@/services/service-crm/technician-stock-service";

const inputClasses =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";
const labelClasses =
  "mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500";

type PartsFormProps = {
  mode?: "create" | "edit" | "view";
  id?: string | null;
};

type SelectOption = {
  value: string;
  label: string;
  sku?: string;
};

type PartsFormState = {
  serviceOrderId: string;
  requestedById: string;
  warehouseId: string;
  status: string;
  details: ServicePartsRequisitionDetailFormData[];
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
            .filter(
              ([, val]) => val !== null && val !== undefined && val !== "",
            )
            .map(([k, val]) => `${k}: ${val}`)
            .join(", ");
        } else if (
          parsed &&
          typeof parsed !== "object" &&
          String(parsed) !== "null"
        ) {
          attrLabel = String(parsed);
        }
      }
    } catch {
      if (v.attributesJson && v.attributesJson !== "null") {
        attrLabel = String(v.attributesJson);
      }
    }
    const label = attrLabel
      ? `${v.sku || v.id} (${attrLabel})`
      : v.sku || String(v.id);
    return {
      value: String(v.id),
      label,
      sku: v.sku || "",
    };
  });
}

export default function ServicepartsrequisitionsForm({
  mode = "create",
  id = null,
}: PartsFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [formData, setFormData] = useState<PartsFormState>({
    serviceOrderId: "",
    requestedById: "",
    warehouseId: "",
    status: "REQUESTED",
    details: [],
  });
  const [initialStatus, setInitialStatus] = useState<string>("REQUESTED");
  const [initialIssuedMap, setInitialIssuedMap] = useState<
    Record<string, number>
  >({});
  const [productOptions, setProductOptions] = useState<
    { value: string; label: string }[]
  >([]);
  const [warehouseOptions, setWarehouseOptions] = useState<
    InventorySelectOption[]
  >([]);
  const [locationOptions, setLocationOptions] = useState<
    InventorySelectOption[]
  >([]);
  const [serviceOrderOptions, setServiceRequestOptions] = useState<
    { value: string; label: string }[]
  >([]);
  const [serviceOrdersList, setServiceOrdersList] = useState<
    ServiceOrderRecord[]
  >([]);
  const [employeeOptions, setEmployeeOptions] = useState<
    { value: string; label: string }[]
  >([]);
  const [allTechBalances, setAllTechBalances] = useState<
    TechnicianStockBalanceItem[]
  >([]);
  const [variantsMap, setVariantsMap] = useState<
    Record<string, SelectOption[]>
  >({});
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [loadingRecord, setLoadingRecord] = useState(mode !== "create");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const isLockedCancelled =
    mode === "edit" &&
    !loadingRecord &&
    initialStatus.toUpperCase() === "CANCELLED";
  const isViewMode = mode === "view" || isLockedCancelled;
  const isEditMode = mode !== "create" && !isLockedCancelled;
  const isAlreadyIssuedStatus =
    isEditMode && initialStatus.toUpperCase() === "ISSUED";
  const hasAnyIssuedStock =
    isEditMode &&
    (initialStatus.toUpperCase() === "PARTIALLY_ISSUED" ||
      initialStatus.toUpperCase() === "ISSUED" ||
      Object.values(initialIssuedMap).some((qty) => qty > 0));

  const loadVariantsForProduct = async (
    productId: string,
  ): Promise<SelectOption[]> => {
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

    Promise.all([
      fetchProductOptions(),
      fetchWarehouseOptions(),
      fetchLocationOptions().catch(() => []),
      fetchServiceOrderOptions(),
      fetchEmployeeOptions(),
      fetchServiceOrders().catch(() => []),
      calculateTechnicianStockBalances().catch(() => ({ balances: [], movements: [] })),
    ])
      .then(
        ([
          products,
          warehouses,
          locations,
          requests,
          employees,
          orders,
          techLedger,
        ]) => {
          if (!cancelled) {
            setProductOptions(products);
            setWarehouseOptions(warehouses);
            setLocationOptions(locations);
            setServiceRequestOptions(requests);
            setEmployeeOptions(employees);
            setServiceOrdersList(orders);
            setAllTechBalances(techLedger.balances);

            if (mode === "create") {
              const qpOrderId = searchParams?.get("serviceOrderId") || "";
              const qpTechId = searchParams?.get("requestedById") || "";
              const qpWarehouseId = searchParams?.get("warehouseId") || "";
              const qpProductId = searchParams?.get("productId") || "";
              const qpVariantId = searchParams?.get("variantId") || "";

              const savedWhId = getSavedFieldWarehouseId();
              const detectedWhId =
                qpWarehouseId ||
                (savedWhId &&
                warehouses.some((w) => String(w.value) === String(savedWhId))
                  ? savedWhId
                  : detectFieldTechnicianWarehouseId(warehouses));

              let resolvedTechId = qpTechId;
              if (!resolvedTechId && qpOrderId) {
                const matchedOrder = orders.find(
                  (o) => String(o.id) === String(qpOrderId),
                );
                if (matchedOrder?.assignedTechnicianId) {
                  resolvedTechId = String(matchedOrder.assignedTechnicianId);
                }
              }

              setFormData((prev) => ({
                ...prev,
                serviceOrderId: qpOrderId || prev.serviceOrderId,
                requestedById: resolvedTechId || prev.requestedById,
                warehouseId: detectedWhId || prev.warehouseId,
                status: qpProductId ? "ISSUED" : prev.status,
                details: qpProductId
                  ? [
                      {
                        productId: qpProductId,
                        variantId: qpVariantId || "",
                        variantSku: "",
                        quantityRequested: 1,
                        quantityIssued: 1,
                      },
                    ]
                  : prev.details,
              }));

              if (qpProductId) {
                void loadVariantsForProduct(qpProductId);
              }
            }
          }
        },
      )
      .catch((err) =>
        console.error("Failed to load parts requisition options", err),
      )
      .finally(() => {
        if (!cancelled) setLoadingOptions(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadRecord() {
      if (mode === "create" || !id) {
        setLoadingRecord(false);
        return;
      }

      try {
        setLoadingRecord(true);
        const record = await getServicePartsRequisitionById(id);

        if (!cancelled) {
          const issuedMap: Record<string, number> = {};
          const detailsList: ServicePartsRequisitionDetailFormData[] =
            Array.isArray(record.details)
              ? record.details.map((detail, idx) => {
                  const issuedQty = Number(detail.quantityIssued ?? 0);
                  issuedMap[String(detail.id ?? `idx-${idx}`)] = issuedQty;
                  return {
                    id: detail.id,
                    productId: detail.productId ? String(detail.productId) : "",
                    variantId: detail.variantId ? String(detail.variantId) : "",
                    variantSku: detail.variantSku || "",
                    locationId: detail.locationId ? String(detail.locationId) : "",
                    quantityRequested: detail.quantityRequested ?? 1,
                    quantityIssued: detail.quantityIssued ?? 0,
                  };
                })
              : [];

          setInitialStatus(record.status || "REQUESTED");
          setInitialIssuedMap(issuedMap);
          setFormData({
            serviceOrderId:
              (record.serviceOrderId ?? record.serviceOrder?.id) == null
                ? ""
                : String(record.serviceOrderId ?? record.serviceOrder?.id),
            requestedById:
              record.requestedById == null ? "" : String(record.requestedById),
            warehouseId:
              (record.warehouseId ?? record.warehouse?.id) == null
                ? ""
                : String(record.warehouseId ?? record.warehouse?.id),
            status: record.status || "REQUESTED",
            details: detailsList,
          });

          detailsList.forEach((d) => {
            if (d.productId) {
              void loadVariantsForProduct(String(d.productId));
            }
          });
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load parts requisition.",
          );
        }
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    }

    void loadRecord();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, mode]);

  const handleChange = (
    event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    const { name, value } = event.target;
    setFormData((previous) => {
      const next = {
        ...previous,
        [name]: value,
      };
      // When warehouse changes, clear line bin / location selections
      if (name === "warehouseId" && value !== previous.warehouseId) {
        next.details = previous.details.map((d) => ({ ...d, locationId: "" }));
      }
      // When Service Order changes, auto-populate assigned technician if not already chosen
      if (name === "serviceOrderId" && value) {
        const matchedOrder = serviceOrdersList.find(
          (o) => String(o.id) === String(value),
        );
        if (matchedOrder?.assignedTechnicianId && !previous.requestedById) {
          next.requestedById = String(matchedOrder.assignedTechnicianId);
        }
      }
      return next;
    });
  };

  const isBinManagedWarehouse = useMemo(() => {
    if (!formData.warehouseId) return false;
    return Boolean(
      warehouseOptions.find((w) => String(w.value) === String(formData.warehouseId))?.binManaged,
    );
  }, [warehouseOptions, formData.warehouseId]);

  const filteredLocationOptions = useMemo(() => {
    if (!formData.warehouseId) return [];
    return locationOptions.filter(
      (loc) => !loc.warehouseId || String(loc.warehouseId) === String(formData.warehouseId),
    );
  }, [locationOptions, formData.warehouseId]);

  // Technician's current in-hand kit items
  const selectedTechInHandItems = useMemo(() => {
    if (!formData.requestedById) return [];
    return allTechBalances.filter(
      (b) =>
        String(b.technicianId) === String(formData.requestedById) &&
        b.inHandQuantity > 0,
    );
  }, [allTechBalances, formData.requestedById]);

  const getTechInHandForRow = (
    productId?: string | number | null,
    variantId?: string | number | null,
  ): number | null => {
    if (!formData.requestedById || !productId) return null;
    const match = allTechBalances.find(
      (b) =>
        String(b.technicianId) === String(formData.requestedById) &&
        String(b.productId) === String(productId) &&
        (!variantId || String(b.variantId || "") === String(variantId)),
    );
    return match ? match.inHandQuantity : 0;
  };

  const handlePickFromTechKit = async (item: TechnicianStockBalanceItem) => {
    if (isAlreadyIssuedStatus || isViewMode) return;
    if (item.productId) {
      await loadVariantsForProduct(String(item.productId));
    }
    setFormData((prev) => {
      const existingIdx = prev.details.findIndex(
        (d) =>
          String(d.productId) === String(item.productId) &&
          String(d.variantId || "") === String(item.variantId || ""),
      );
      if (existingIdx >= 0) {
        const updated = [...prev.details];
        const current = updated[existingIdx];
        const nextReq = Number(current.quantityRequested || 0) + 1;
        const nextIss =
          prev.status === "ISSUED"
            ? Number(current.quantityIssued || 0) + 1
            : Number(current.quantityIssued || 0);
        updated[existingIdx] = {
          ...current,
          quantityRequested: nextReq,
          quantityIssued: nextIss,
        };
        return { ...prev, details: updated };
      }

      const issueImmediately = prev.status === "ISSUED";
      return {
        ...prev,
        details: [
          ...prev.details,
          {
            productId: String(item.productId),
            variantId: item.variantId ? String(item.variantId) : "",
            variantSku: "",
            locationId: filteredLocationOptions.length === 1 ? filteredLocationOptions[0].value : "",
            quantityRequested: 1,
            quantityIssued: issueImmediately ? 1 : 0,
          },
        ],
      };
    });
  };

  const handleAddRow = () => {
    setFormData((previous) => ({
      ...previous,
      details: [
        ...previous.details,
        {
          productId: "",
          variantId: "",
          variantSku: "",
          locationId: filteredLocationOptions.length === 1 ? filteredLocationOptions[0].value : "",
          quantityRequested: 1,
          quantityIssued: previous.status === "ISSUED" ? 1 : 0,
        },
      ],
    }));
  };

  const handleRemoveRow = (index: number) => {
    setFormData((previous) => ({
      ...previous,
      details: previous.details.filter(
        (_, currentIndex) => currentIndex !== index,
      ),
    }));
  };

  const handleDetailChange = (
    index: number,
    field: keyof ServicePartsRequisitionDetailFormData,
    value: string | number | null,
  ) => {
    setFormData((previous) => {
      const details = [...previous.details];
      details[index] = {
        ...details[index],
        [field]: value,
      } as ServicePartsRequisitionDetailFormData;

      let nextStatus = previous.status;
      if (
        (field === "quantityIssued" || field === "quantityRequested") &&
        previous.status !== "CANCELLED"
      ) {
        const hasAnyIssued = details.some(
          (d) => Number(d.quantityIssued ?? 0) > 0,
        );
        const allFullyIssued =
          details.length > 0 &&
          details.every(
            (d) =>
              Number(d.quantityRequested ?? 0) > 0 &&
              Number(d.quantityIssued ?? 0) >= Number(d.quantityRequested ?? 0),
          );
        if (allFullyIssued) {
          nextStatus = "ISSUED";
        } else if (hasAnyIssued) {
          nextStatus = "PARTIALLY_ISSUED";
        } else {
          nextStatus = "REQUESTED";
        }
      }

      return { ...previous, status: nextStatus, details };
    });
  };

  const handleProductChange = async (index: number, productId: string) => {
    handleDetailChange(index, "productId", productId);
    handleDetailChange(index, "variantId", "");
    handleDetailChange(index, "variantSku", "");

    if (productId) {
      await loadVariantsForProduct(productId);
    }
  };

  const handleVariantChange = (index: number, variantId: string) => {
    const productId = String(formData.details[index]?.productId || "");
    const variants = variantsMap[productId] || [];
    const selectedVariant = variants.find(
      (v) => String(v.value) === String(variantId),
    );

    setFormData((prev) => {
      const details = [...prev.details];
      const current = details[index];
      if (current) {
        details[index] = {
          ...current,
          variantId,
          variantSku: selectedVariant?.sku || "",
        };
      }
      return { ...prev, details };
    });
  };

  const handleSave = async () => {
    if (isViewMode) return;

    if (!formData.serviceOrderId) {
      setError("Service Order ID is required");
      return;
    }

    if (isBinManagedWarehouse && formData.status !== "CANCELLED") {
      const missingBinIdx = formData.details.findIndex(
        (d) => d.productId && !d.locationId,
      );
      if (missingBinIdx >= 0) {
        setError(`Row ${missingBinIdx + 1}: Bin / Location is required for this bin-managed warehouse.`);
        return;
      }
    }

    setIsSubmitting(true);
    setError("");

    try {
      const payload: ServicePartsRequisitionFormData = {
        serviceOrderId: Number(formData.serviceOrderId),
        requestedById: formData.requestedById
          ? Number(formData.requestedById)
          : null,
        warehouseId: formData.warehouseId ? Number(formData.warehouseId) : null,
        status: formData.status as ServicePartsRequisitionFormData["status"],
        details: formData.details.map((detail) => ({
          ...detail,
          productId: detail.productId ? Number(detail.productId) : null,
          variantId: detail.variantId ? Number(detail.variantId) : null,
          variantSku: detail.variantSku || null,
          locationId: detail.locationId ? Number(detail.locationId) : null,
        })),
      };

      if (isEditMode && id) {
        await updateServicePartsRequisition(id, payload);
      } else {
        await createServicePartsRequisition(payload);
      }

      router.push("/service-crm/servicepartsrequisitions");
    } catch (err) {
      console.error(err);
      setError(
        err instanceof Error
          ? err.message
          : "Failed to save parts requisition.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-white px-10 pb-36 font-sans">
      <div className="sticky left-0 right-0 top-0 z-10 flex items-center justify-between bg-white py-10">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            {isViewMode
              ? "View Parts Requisition"
              : isEditMode
                ? "Edit Parts Requisition"
                : "Create Parts Requisition"}
          </h1>
          <p className="text-xs font-medium text-slate-500">
            Service CRM · Parts Requisition & Technician Stock Consumption
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.push("/service-crm/servicepartsrequisitions")}
            className="flex items-center gap-2 rounded-lg px-5 py-2 text-xs font-bold uppercase text-slate-500 transition-all hover:bg-slate-50"
          >
            <Undo2 size={16} />
            {isViewMode ? "Back" : "Discard"}
          </button>

          {!isViewMode && (
            <button
              type="button"
              onClick={() => void handleSave()}
              disabled={isSubmitting || loadingRecord}
              className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isSubmitting ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Save size={16} />
              )}
              {isSubmitting
                ? "Saving..."
                : isEditMode
                  ? "Update now"
                  : "Save now"}
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
          {error}
        </div>
      )}

      {loadingRecord ? (
        <div className="py-20 text-center text-sm text-slate-400">
          Loading parts requisition...
        </div>
      ) : (
        <fieldset disabled={isViewMode} className="min-w-0">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-8">
              <section className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
                <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
                  <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
                    <Boxes size={18} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                      Requisition Information
                    </h3>
                    <p className="text-xs text-slate-500">
                      Link the requisition to a Service Order and the assigned
                      Field Technician.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                  <div>
                    <label className={labelClasses}>Service Order</label>
                    <SearchableSelect
                      name="serviceOrderId"
                      value={formData.serviceOrderId}
                      onChange={handleChange}
                      disabled={loadingOptions || hasAnyIssuedStock}
                      className={inputClasses}
                    >
                      <option value="">Select Service Order...</option>
                      {serviceOrderOptions.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </SearchableSelect>
                  </div>

                  <div>
                    <label className={labelClasses}>
                      Technician / Requested By (Employee)
                    </label>
                    <SearchableSelect
                      name="requestedById"
                      placeholder="Select Technician..."
                      options={employeeOptions}
                      value={formData.requestedById}
                      onChange={(event) =>
                        setFormData((prev) => ({
                          ...prev,
                          requestedById: event.target.value,
                        }))
                      }
                      disabled={loadingOptions || isAlreadyIssuedStatus}
                      className={inputClasses}
                    >
                      <option value="">Select Employee...</option>
                      {employeeOptions.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </SearchableSelect>
                  </div>
                </div>
              </section>

              <section className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
                <div className="mb-8 flex items-center justify-between gap-4 border-b border-slate-50 pb-4">
                  <div className="flex items-center gap-2">
                    <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
                      <Boxes size={18} />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                        Requisition Details
                      </h3>
                      <p className="text-xs text-slate-500">
                        Add the spare parts used or requested by the technician
                        for this service job.
                      </p>
                    </div>
                  </div>

                  {!isAlreadyIssuedStatus && !isViewMode && (
                    <button
                      type="button"
                      onClick={handleAddRow}
                      className="flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-xs font-bold uppercase text-slate-600 transition-all hover:bg-slate-50"
                    >
                      <Plus size={15} />
                      Add Row
                    </button>
                  )}
                </div>

                {formData.details.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 px-6 py-10 text-center text-sm text-slate-400">
                    No parts added yet. Click &ldquo;Add Row&rdquo; or pick
                    directly from the Technician&apos;s In-Hand Kit on the
                    right.
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-slate-100">
                    <table className="w-full min-w-[720px] text-left text-sm">
                      <thead className="border-b border-slate-100 bg-slate-50/70">
                        <tr>
                          <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                            Product
                          </th>
                          <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                            Variant
                          </th>
                          <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                            Bin / Location {isBinManagedWarehouse && <span className="text-red-500">*</span>}
                          </th>
                          <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                            Qty Requested
                          </th>
                          <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                            Qty Issued (Used)
                          </th>
                          <th className="px-4 py-3" />
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-slate-100">
                        {formData.details.map((row, index) => {
                          const rowInitialIssued =
                            initialIssuedMap[
                              String(row.id ?? `idx-${index}`)
                            ] ?? 0;
                          const rowHasIssuedStock = rowInitialIssued > 0;
                          const lockRowIdentity =
                            isAlreadyIssuedStatus || rowHasIssuedStock;
                          const techInHand = getTechInHandForRow(
                            row.productId,
                            row.variantId,
                          );

                          return (
                            <tr
                              key={row.id ?? index}
                              className="align-top hover:bg-slate-50/40"
                            >
                              <td className="px-4 py-3 min-w-[220px]">
                                <SearchableSelect
                                  placeholder="Select Part..."
                                  options={productOptions}
                                  value={
                                    row.productId ? String(row.productId) : ""
                                  }
                                  onChange={(event) =>
                                    void handleProductChange(
                                      index,
                                      event.target.value,
                                    )
                                  }
                                  disabled={loadingOptions || lockRowIdentity}
                                  className={inputClasses}
                                >
                                  <option value="">Select Part...</option>
                                  {productOptions.map((option) => (
                                    <option
                                      key={option.value}
                                      value={option.value}
                                    >
                                      {option.label}
                                    </option>
                                  ))}
                                </SearchableSelect>
                                {techInHand !== null && (
                                  <p
                                    className={`mt-1 text-[11px] font-medium ${
                                      techInHand > 0
                                        ? "text-emerald-600"
                                        : "text-amber-600"
                                    }`}
                                  >
                                    Tech In-Hand Balance: {techInHand}
                                  </p>
                                )}
                              </td>

                              <td className="px-4 py-3 min-w-[180px]">
                                {row.productId ? (
                                  variantsMap[String(row.productId)] &&
                                  variantsMap[String(row.productId)].length >
                                    0 ? (
                                    <SearchableSelect
                                      placeholder="Select Variant..."
                                      options={
                                        variantsMap[String(row.productId)]
                                      }
                                      value={
                                        row.variantId
                                          ? String(row.variantId)
                                          : ""
                                      }
                                      onChange={(event) =>
                                        handleVariantChange(
                                          index,
                                          event.target.value,
                                        )
                                      }
                                      disabled={lockRowIdentity}
                                      className={inputClasses}
                                    >
                                      <option value="">
                                        Select Variant...
                                      </option>
                                      {variantsMap[String(row.productId)].map(
                                        (opt) => (
                                          <option
                                            key={opt.value}
                                            value={opt.value}
                                          >
                                            {opt.label}
                                          </option>
                                        ),
                                      )}
                                    </SearchableSelect>
                                  ) : (
                                    <span className="inline-block rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 text-center text-xs italic text-slate-400">
                                      No variants
                                    </span>
                                  )
                                ) : (
                                  <span className="inline-block px-3 py-2 text-center text-xs italic text-slate-300">
                                    —
                                  </span>
                                )}
                              </td>

                              <td className="px-4 py-3 min-w-[170px]">
                                <SearchableSelect
                                  placeholder="Select Bin..."
                                  options={filteredLocationOptions}
                                  value={row.locationId ? String(row.locationId) : ""}
                                  onChange={(event) =>
                                    handleDetailChange(
                                      index,
                                      "locationId",
                                      event.target.value,
                                    )
                                  }
                                  disabled={loadingOptions || lockRowIdentity || !formData.warehouseId}
                                  className={inputClasses}
                                >
                                  <option value="">Select Bin...</option>
                                  {filteredLocationOptions.map((loc) => (
                                    <option key={loc.value} value={loc.value}>
                                      {loc.label}
                                    </option>
                                  ))}
                                </SearchableSelect>
                              </td>

                              <td className="px-4 py-3 min-w-[120px]">
                                <input
                                  type="number"
                                  min={Math.max(1, rowInitialIssued)}
                                  disabled={isAlreadyIssuedStatus}
                                  value={row.quantityRequested}
                                  onChange={(event) =>
                                    handleDetailChange(
                                      index,
                                      "quantityRequested",
                                      event.target.value,
                                    )
                                  }
                                  className={inputClasses}
                                />
                              </td>

                              <td className="px-4 py-3 min-w-[120px]">
                                <input
                                  type="number"
                                  min={rowInitialIssued}
                                  disabled={isAlreadyIssuedStatus}
                                  value={row.quantityIssued}
                                  onChange={(event) =>
                                    handleDetailChange(
                                      index,
                                      "quantityIssued",
                                      event.target.value,
                                    )
                                  }
                                  className={inputClasses}
                                />
                              </td>

                              <td className="px-4 py-3 text-right">
                                {!lockRowIdentity && !isViewMode && (
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveRow(index)}
                                    title="Delete row"
                                    className="erp-delete-icon-button"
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
                )}
              </section>
            </div>

            <aside className="lg:col-span-4 space-y-6">
              <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
                <div className="mb-3 flex items-center gap-2">
                  <Settings2 size={18} className="text-accent-blue" />
                  <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                    Requisition Setup
                  </h3>
                </div>

                <p className="mb-5 text-xs leading-relaxed text-slate-500">
                  Select the source warehouse (use the{" "}
                  <span className="font-semibold text-slate-700">
                    Field Technician Warehouse
                  </span>{" "}
                  when consuming parts from a technician&apos;s kit) and status.
                </p>

                <div className="space-y-5">
                  <div>
                    <label className={labelClasses}>Warehouse</label>
                    <SearchableSelect
                      name="warehouseId"
                      value={formData.warehouseId}
                      onChange={handleChange}
                      disabled={loadingOptions || hasAnyIssuedStock}
                      className={inputClasses}
                    >
                      <option value="">Select Warehouse...</option>
                      {warehouseOptions.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </SearchableSelect>
                  </div>

                  <div>
                    <label className={labelClasses}>Status</label>
                    <select
                      name="status"
                      value={formData.status}
                      onChange={handleChange}
                      className={inputClasses}
                    >
                      {!hasAnyIssuedStock && (
                        <option value="REQUESTED">Requested</option>
                      )}
                      {!isAlreadyIssuedStatus && (
                        <option value="PARTIALLY_ISSUED">
                          Partially Issued
                        </option>
                      )}
                      <option value="ISSUED">Issued (Consumed on Job)</option>
                      <option value="CANCELLED">Cancelled</option>
                    </select>
                  </div>
                </div>
              </section>

              {/* Technician In-Hand Kit Stock Card */}
              <section className="rounded-2xl border border-blue-100 bg-gradient-to-b from-blue-50/70 to-white p-6 shadow-sm">
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <UserCheck size={18} className="text-accent-blue" />
                    <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                      Technician In-Hand Kit
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      router.push(
                        formData.requestedById
                          ? `/service-crm/technician-stock/new?type=KIT_ISSUE&technicianId=${encodeURIComponent(
                              formData.requestedById,
                            )}`
                          : "/service-crm/technician-stock",
                      )
                    }
                    className="text-[11px] font-bold text-accent-blue hover:underline"
                  >
                    + Replenish Kit
                  </button>
                </div>

                {!formData.requestedById ? (
                  <p className="text-xs text-slate-500">
                    Select a Service Order or Technician to view the spare parts
                    currently in the technician&apos;s custody.
                  </p>
                ) : selectedTechInHandItems.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-blue-200 bg-white/80 p-4 text-center">
                    <Package className="mx-auto mb-1.5 h-5 w-5 text-slate-400" />
                    <p className="text-xs font-medium text-slate-600">
                      No spare parts currently in hand for this technician.
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        router.push(
                          `/service-crm/technician-stock/new?type=KIT_ISSUE&technicianId=${encodeURIComponent(
                            formData.requestedById,
                          )}`,
                        )
                      }
                      className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-accent-blue hover:underline"
                    >
                      Issue Spare Parts to Technician →
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <p className="text-xs text-slate-600">
                      Click a part from the technician&apos;s bag to add it to
                      this job:
                    </p>
                    <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                      {selectedTechInHandItems.map((item) => (
                        <div
                          key={`${item.productId}-${item.variantId || "base"}`}
                          className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-white p-3 shadow-xs"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-slate-800">
                              {item.productName}
                            </p>
                            {item.variantLabel && item.variantLabel !== "Standard" && (
                              <p className="truncate text-[11px] text-slate-500">
                                {item.variantLabel}
                              </p>
                            )}
                            <span className="mt-0.5 inline-block rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                              {item.inHandQuantity} in hand
                            </span>
                          </div>
                          {!isAlreadyIssuedStatus && !isViewMode && (
                            <button
                              type="button"
                              onClick={() => void handlePickFromTechKit(item)}
                              className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1.5 text-xs font-bold text-accent-blue transition-colors hover:bg-blue-100"
                            >
                              <Wrench className="h-3 w-3" />
                              Use
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            </aside>
          </div>
        </fieldset>
      )}
    </div>
  );
}
