"use client";
import SearchableSelect from "@/components/ui/SearchableSelect";
import SerialNumbersInput from "@/components/ui/SerialNumbersInput";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Package, Plus, RotateCcw, Save, Send, Trash2, Undo2 } from "lucide-react";
import { Input } from "@/components/ui/Input";
import type { InventorySelectOption } from "@/types/inventory/inventory";
import type { GoodsReceiptDetailFormData, GoodsReceiptFormData } from "@/types/inventory/goods-receipt";
import type { BatchRecord } from "@/types/inventory/batch";
import { buildGoodsReceiptPayload, createGoodsReceipt, createGoodsReceiptReturn, emptyGoodsReceiptFormData, fetchGoodsReceipts, getGoodsReceiptById, postGoodsReceipt, updateGoodsReceipt } from "@/services/inventory/goods-receipt-service";
import { createBatch, fetchBatches, updateBatch } from "@/services/inventory/batch-service";
import { fetchBusinessPartnerOptions } from "@/services/inventory/business-partner-service";
import { fetchProductOptions, getProductById } from "@/services/inventory/product-service";
import { fetchPurchaseOrderOptions, getPurchaseOrderById } from "@/services/inventory/purchase-order-service";
import { resolveNetGrnUnitCostFromPo } from "@/utils/purchase-costs";
import { fetchWarehouseOptions } from "@/services/inventory/warehouse-service";
import { fetchLocationOptions } from "@/services/organizations/location-service";

type GoodsReceiptFormProps = {
  mode: "create" | "edit" | "view";
  id: string | null;
};

function formatVariantOptions(variants: any[]): InventorySelectOption[] {
  return (variants || []).map((v: any) => {
    let attrLabel = "";
    try {
      if (v.attributesJson && v.attributesJson !== "null") {
        const parsed = typeof v.attributesJson === "string" ? JSON.parse(v.attributesJson) : v.attributesJson;
        if (parsed && typeof parsed === "object" && Object.keys(parsed).length > 0) {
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
    };
  });
}

function createEmptyDetail(id = Date.now()): GoodsReceiptDetailFormData {
  return {
    id,
    productId: "",
    variantId: "",
    variant: "",
    productName: "",
    quantity: "0",
    unitCost: "0",
    locationId: "",
    batchNo: "",
    manufactureDate: "",
    expiryDate: "",
    serialNumbers: "",
  };
}

export default function GoodsReceiptForm({ mode, id }: GoodsReceiptFormProps) {
  const router = useRouter();
  const [formData, setFormData] = useState<GoodsReceiptFormData>(emptyGoodsReceiptFormData);
  const [loading, setLoading] = useState(Boolean(id && mode !== "create"));
  const isLockedNonDraft =
    mode === "edit" &&
    !loading &&
    Boolean(formData.status) &&
    formData.status.toUpperCase() !== "DRAFT";
  const isViewMode = mode === "view" || isLockedNonDraft;
  const isEditMode = mode === "edit" && !isLockedNonDraft;
  const [saving, setSaving] = useState(false);
  const [isPosting, setIsPosting] = useState(false);
  const [isReturning, setIsReturning] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [variantsMap, setVariantsMap] = useState<Record<string, InventorySelectOption[]>>({});
  const [productTrackingMap, setProductTrackingMap] = useState<
    Record<string, { isBatchManaged: boolean; isSerialManaged: boolean; name: string }>
  >({});
  const [batchesList, setBatchesList] = useState<BatchRecord[]>([]);

  const [poOptions, setPoOptions] = useState<InventorySelectOption[]>([]);
  const [vendorOptions, setVendorOptions] = useState<InventorySelectOption[]>([]);
  const [warehouseOptions, setWarehouseOptions] = useState<InventorySelectOption[]>([]);
  const [locationOptions, setLocationOptions] = useState<InventorySelectOption[]>([]);
  const [productOptions, setProductOptions] = useState<InventorySelectOption[]>([]);

  const selectedWarehouseOption = useMemo(
    () => warehouseOptions.find((w) => String(w.value) === String(formData.warehouseId)),
    [warehouseOptions, formData.warehouseId],
  );
  const isBinManagedWarehouse = Boolean(selectedWarehouseOption?.binManaged);
  const filteredLocationOptions = useMemo(() => {
    if (!formData.warehouseId) return locationOptions;
    return locationOptions.filter(
      (loc) => !loc.warehouseId || String(loc.warehouseId) === String(formData.warehouseId),
    );
  }, [locationOptions, formData.warehouseId]);

  const pageTitle = useMemo(() => {
    if (isViewMode) return "View Goods Receipt";
    if (isEditMode) return "Edit Goods Receipt";
    return "Create New Goods Receipt";
  }, [isEditMode, isViewMode]);

  const totalQuantity = useMemo(
    () =>
      formData.details.reduce(
        (sum, row) => sum + (Number(row.quantity) || 0),
        0,
      ),
    [formData.details],
  );

  const isDraft = formData.status?.toUpperCase() === "DRAFT";
  const isPosted = formData.status?.toUpperCase() === "POSTED";
  const isPurchaseOrderLinked = Boolean(formData.purchaseOrderId);

  const loadVariantsForProducts = async (productIds: string[]) => {
    const uniqueIds = Array.from(new Set(productIds.filter(Boolean)));
    if (uniqueIds.length === 0) return;
    try {
      const variantEntries = await Promise.allSettled(
        uniqueIds.map(async (productId) => {
          const prod = await getProductById(productId);
          return {
            productId,
            options: prod?.variants && prod.variants.length > 0 ? formatVariantOptions(prod.variants) : [],
            isBatchManaged: Boolean(prod?.isBatchManaged),
            isSerialManaged: Boolean(prod?.isSerialManaged),
            name: prod?.name || prod?.sku || `Product #${productId}`,
          };
        })
      );
      const newVariantsMap: Record<string, InventorySelectOption[]> = {};
      const newTrackingMap: Record<string, { isBatchManaged: boolean; isSerialManaged: boolean; name: string }> = {};
      for (const res of variantEntries) {
        if (res.status === "fulfilled") {
          newVariantsMap[res.value.productId] = res.value.options;
          newTrackingMap[res.value.productId] = {
            isBatchManaged: res.value.isBatchManaged,
            isSerialManaged: res.value.isSerialManaged,
            name: res.value.name,
          };
        }
      }
      setVariantsMap((prev) => ({ ...prev, ...newVariantsMap }));
      setProductTrackingMap((prev) => ({ ...prev, ...newTrackingMap }));
    } catch (err) {
      console.error("Failed to load product variants:", err);
    }
  };

  const loadData = async (receiptId: string, showLoader = true) => {
    try {
      if (showLoader) setLoading(true);
      setErrorMessage("");
      const data = await getGoodsReceiptById(receiptId);
      setFormData(data);
      const productIds = (data.details || []).map((d) => String(d.productId)).filter(Boolean);
      void loadVariantsForProducts(productIds);
    } catch (error) {
      console.error("Failed to load GRN", error);
      setErrorMessage(error instanceof Error ? error.message : "Failed to load goods receipt.");
    } finally {
      if (showLoader) setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;

    async function loadSelectOptions() {
      const [purchaseOrders, vendors, warehouses, locations, products, batchesRes] = await Promise.allSettled([
        fetchPurchaseOrderOptions({ receivableOnly: mode === "create" }),
        fetchBusinessPartnerOptions(),
        fetchWarehouseOptions(),
        fetchLocationOptions(),
        fetchProductOptions(),
        fetchBatches({ page: 1, limit: 500 }),
      ]);

      if (cancelled) return;

      if (purchaseOrders.status === "fulfilled") setPoOptions(purchaseOrders.value);
      if (vendors.status === "fulfilled") setVendorOptions(vendors.value);
      if (warehouses.status === "fulfilled") setWarehouseOptions(warehouses.value);
      if (locations.status === "fulfilled") setLocationOptions(locations.value);
      if (products.status === "fulfilled") setProductOptions(products.value);
      if (batchesRes.status === "fulfilled") setBatchesList(batchesRes.value.data);
    }

    loadSelectOptions().catch((error) => {
      console.error("Failed to load GRN dropdown options:", error);
    });

    if (mode !== "create" && id) {
      void loadData(id);
    } else {
      setLoading(false);
    }

    return () => {
      cancelled = true;
    };
  }, [mode, id]);

  const handleChange = <K extends keyof GoodsReceiptFormData>(
    field: K,
    value: GoodsReceiptFormData[K],
  ) => {
    setFormData((previous) => {
      if (field === "warehouseId" && String(previous.warehouseId) !== String(value)) {
        return {
          ...previous,
          warehouseId: String(value),
          details: previous.details.map((d) => ({ ...d, locationId: "" })),
        };
      }
      return { ...previous, [field]: value };
    });
  };

  const handlePoChange = async (poId: string) => {
    handleChange("purchaseOrderId", poId);

    if (!poId) {
      handleChange("purchaseOrderNo", "");
      handleChange("details", []);
      return;
    }

    try {
      setErrorMessage("");
      const [poData, grnListResult] = await Promise.all([
        getPurchaseOrderById(poId),
        fetchGoodsReceipts({ page: 1, limit: 500 }).catch(() => ({ data: [], total: 0 })),
      ]);

      // Sum any quantities already received in existing Goods Receipts for this PO
      const linkedGrnIds = grnListResult.data
        .filter((grn) => String(grn.purchaseOrderId) === String(poId))
        .map((grn) => grn.id);

      const grnQtyByProduct = new Map<string, number>();
      if (linkedGrnIds.length > 0) {
        const fullGrns = await Promise.allSettled(
          linkedGrnIds.map((grnId) => getGoodsReceiptById(grnId)),
        );
        for (const res of fullGrns) {
          if (res.status === "fulfilled") {
            for (const d of res.value.details || []) {
              const prodId = String(d.productId || "");
              const qty = Number(d.quantity || 0);
              if (prodId && qty > 0) {
                grnQtyByProduct.set(prodId, (grnQtyByProduct.get(prodId) || 0) + qty);
              }
            }
          }
        }
      }

      const details: GoodsReceiptDetailFormData[] = poData.details
        .map((detail, index) => {
          const prodId = String(detail.product || "");
          const orderedQty = Number(detail.orderedQty || 0);
          const poReceivedQty = Number(detail.receivedQty || 0) - Number(detail.returnedQty || 0);
          const grnReceivedQty = prodId ? grnQtyByProduct.get(prodId) || 0 : 0;
          const effectiveReceived = Math.max(poReceivedQty, grnReceivedQty);
          const remainingQty = Math.max(orderedQty - effectiveReceived, 0);

          const netUnitCost = resolveNetGrnUnitCostFromPo(poData.details, poData.costs, index);

          return {
            id: Date.now() + index,
            productId: prodId,
            variantId: detail.variant || detail.variantId || "",
            variant: detail.variant || detail.variantId || "",
            productName: "",
            quantity: remainingQty.toString(),
            unitCost: netUnitCost > 0 ? netUnitCost.toFixed(2) : detail.unitPrice || "0",
            locationId: "",
            batchNo: "",
            manufactureDate: "",
            expiryDate: "",
            serialNumbers: "",
          };
        })
        .filter((d) => Number(d.quantity) > 0);

      setFormData((previous) => ({
        ...previous,
        purchaseOrderId: poId,
        purchaseOrderNo: poData.poNo || "",
        vendorId: poData.vendor || "",
        warehouseId: poData.warehouse || "",
        details,
      }));

      const productIds = details.map((d) => String(d.productId)).filter(Boolean);
      void loadVariantsForProducts(productIds);
    } catch (error) {
      console.error("Failed to load PO details", error);
      setErrorMessage(error instanceof Error ? error.message : "Failed to load purchase order details.");
    }
  };

  const handleDetailChange = <K extends keyof GoodsReceiptDetailFormData>(
    index: number,
    field: K,
    value: GoodsReceiptDetailFormData[K],
  ) => {
    const newDetails = formData.details.map((detail, currentIndex) => {
      if (currentIndex !== index) return detail;
      if (field === "productId") {
        return {
          ...detail,
          productId: value as string,
          variantId: "",
          variant: "",
          batchId: "",
          batchNo: "",
          manufactureDate: "",
          expiryDate: "",
        };
      }
      if (field === "batchNo") {
        const enteredBatchNo = String(value || "").trim();
        const matchedBatch = batchesList.find(
          (b) =>
            String(b.productId) === String(detail.productId) &&
            b.batchNo.trim().toLowerCase() === enteredBatchNo.toLowerCase(),
        );
        if (matchedBatch) {
          return {
            ...detail,
            batchId: String(matchedBatch.id),
            batchNo: String(value),
            manufactureDate: matchedBatch.manufactureDate
              ? String(matchedBatch.manufactureDate).split("T")[0]
              : detail.manufactureDate,
            expiryDate: matchedBatch.expiryDate
              ? String(matchedBatch.expiryDate).split("T")[0]
              : detail.expiryDate,
          };
        }
        return {
          ...detail,
          batchId: "",
          batchNo: String(value),
        };
      }
      return { ...detail, [field]: value };
    });
    handleChange("details", newDetails);

    if (field === "productId" && value) {
      void loadVariantsForProducts([String(value)]);
    }
  };

  const addDetailRow = () => {
    handleChange("details", [...formData.details, createEmptyDetail()]);
  };

  const removeDetailRow = (index: number) => {
    handleChange(
      "details",
      formData.details.filter((_, currentIndex) => currentIndex !== index),
    );
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (isViewMode) {
      router.back();
      return;
    }

    try {
      setSaving(true);
      setErrorMessage("");

      // Validate and sync Batch records for batch-enabled products
      const updatedDetails = [...formData.details];
      for (let i = 0; i < updatedDetails.length; i++) {
        const row = updatedDetails[i];
        const productMeta = productTrackingMap[String(row.productId)];
        const isBatchEnabled = Boolean(productMeta?.isBatchManaged);
        const trimmedBatchNo = (row.batchNo || "").trim();
        const productLabel =
          productMeta?.name ||
          productOptions.find((p) => p.value === String(row.productId))?.label ||
          `Line ${i + 1}`;

        if (isBinManagedWarehouse && !String(row.locationId || "").trim()) {
          throw new Error(
            `Bin / Location is required for "${productLabel}" (Line ${i + 1}) because the selected warehouse is bin-managed.`,
          );
        }

        if (isBatchEnabled) {
          if (!trimmedBatchNo) {
            throw new Error(`Batch No is required for batch-enabled product "${productLabel}" (Line ${i + 1}).`);
          }
          if (row.manufactureDate && row.expiryDate && row.expiryDate < row.manufactureDate) {
            throw new Error(`Expiry Date cannot be earlier than Manufacture Date for batch "${trimmedBatchNo}" (Line ${i + 1}).`);
          }

          // Check against Batch records (org.enterprise.inventory.entity.Batch)
          const existingSameNoOtherProduct = batchesList.find(
            (b) =>
              b.batchNo.trim().toLowerCase() === trimmedBatchNo.toLowerCase() &&
              b.productId &&
              String(b.productId) !== String(row.productId),
          );
          if (existingSameNoOtherProduct) {
            throw new Error(
              `Batch No "${trimmedBatchNo}" already belongs to another product (${existingSameNoOtherProduct.product || existingSameNoOtherProduct.productId}).`,
            );
          }

          const existingBatchForProduct = batchesList.find(
            (b) =>
              b.batchNo.trim().toLowerCase() === trimmedBatchNo.toLowerCase() &&
              String(b.productId) === String(row.productId),
          );

          if (existingBatchForProduct && existingBatchForProduct.active === false) {
            throw new Error(`Batch "${trimmedBatchNo}" is inactive for product "${productLabel}".`);
          }

          if (existingBatchForProduct) {
            // Update manufactureDate / expiryDate on existing Batch if changed
            try {
              const savedBatch: any = await updateBatch(existingBatchForProduct.id, {
                batchNo: trimmedBatchNo,
                product: { id: Number(row.productId) },
                manufactureDate: row.manufactureDate || existingBatchForProduct.manufactureDate || null,
                expiryDate: row.expiryDate || existingBatchForProduct.expiryDate || null,
                active: true,
              });
              updatedDetails[i] = {
                ...row,
                batchId: String(savedBatch?.id || existingBatchForProduct.id),
                batchNo: trimmedBatchNo,
              };
            } catch {
              updatedDetails[i] = {
                ...row,
                batchId: String(existingBatchForProduct.id),
                batchNo: trimmedBatchNo,
              };
            }
          } else {
            // Create Batch in org.enterprise.inventory.entity.Batch so batch_id is guaranteed to exist
            try {
              const createdBatch: any = await createBatch({
                batchNo: trimmedBatchNo,
                product: { id: Number(row.productId) },
                manufactureDate: row.manufactureDate || null,
                expiryDate: row.expiryDate || null,
                active: true,
              });
              if (createdBatch?.id) {
                updatedDetails[i] = {
                  ...row,
                  batchId: String(createdBatch.id),
                  batchNo: trimmedBatchNo,
                };
              }
            } catch {
              // Backend GoodsReceiptService.findOrCreateBatch will also handle it
            }
          }
        } else if (trimmedBatchNo) {
          throw new Error(
            `Product "${productLabel}" (Line ${i + 1}) is not batch-enabled. Enable "Batch Managed" on the product first.`,
          );
        }
      }

      const payload = buildGoodsReceiptPayload({
        ...formData,
        details: updatedDetails,
      });

      if (mode === "create") {
        await createGoodsReceipt(payload);
      } else if (isEditMode && id) {
        await updateGoodsReceipt(id, payload);
      }

      router.push("/inventory/goodsreceipt");
      router.refresh();
    } catch (error) {
      console.error("Failed to save GRN", error);
      setErrorMessage(error instanceof Error ? error.message : "Failed to save goods receipt.");
    } finally {
      setSaving(false);
    }
  };

  const handlePost = async () => {
    if (!id) return;

    try {
      setIsPosting(true);
      setErrorMessage("");
      await postGoodsReceipt(id);
      await loadData(id, false);
      router.refresh();
    } catch (error) {
      console.error("Failed to post goods receipt", error);
      setErrorMessage(error instanceof Error ? error.message : "Failed to post goods receipt.");
    } finally {
      setIsPosting(false);
    }
  };

  const handleReturn = async () => {
    if (!id) return;

    try {
      setIsReturning(true);
      setErrorMessage("");
      const result = await createGoodsReceiptReturn(id);
      router.push(`/inventory/goodsreceipt/${result.id}?mode=edit`);
    } catch (error) {
      console.error("Failed to create return", error);
      setErrorMessage(error instanceof Error ? error.message : "Failed to create return GRN.");
    } finally {
      setIsReturning(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white p-10 font-sans">
        <div className="py-5">
          <div className="z-50 h-1 w-full overflow-hidden bg-gray-200">
            <div className="h-full animate-linear-loading bg-blue-100" />
          </div>
          <div className="animate-pulse py-20 text-center text-sm text-slate-400">
            Loading goods receipt...
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="min-h-screen bg-white px-10 pb-36 font-sans">
      <div className="sticky left-0 right-0 top-0 z-10 mx-auto flex items-center justify-between bg-white py-10">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">{pageTitle}</h1>
          <p className="text-xs font-medium text-slate-500">
            Inventory Management · Goods Receipt
            {formData.grnNo ? ` · ${formData.grnNo}` : ""}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="flex items-center gap-2 rounded-lg px-5 py-2 text-xs font-bold uppercase text-slate-500 transition-all hover:bg-slate-50 hover:cursor-pointer"
          >
            <Undo2 size={16} />
            {isViewMode ? "Back" : "Discard"}
          </button>

          {isViewMode && isDraft && id && (
            <button
              type="button"
              onClick={() => router.push(`/inventory/goodsreceipt/${id}?mode=edit`)}
              className="rounded-lg border border-slate-200 bg-white px-5 py-2 text-xs font-bold uppercase text-slate-600 transition-all hover:bg-slate-50 hover:cursor-pointer"
            >
              Edit
            </button>
          )}

          {isDraft && id && (
            <button
              type="button"
              onClick={handlePost}
              disabled={isPosting || saving}
              className="flex items-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50 px-5 py-2 text-xs font-bold uppercase text-indigo-700 transition-all hover:bg-indigo-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-70 hover:cursor-pointer"
            >
              <Send size={15} />
              {isPosting ? "Posting..." : "Post Receipt"}
            </button>
          )}

          {isViewMode && isPosted && id && (
            <button
              type="button"
              onClick={handleReturn}
              disabled={isReturning}
              className="flex items-center gap-2 rounded-lg border border-red-200 bg-white px-5 py-2 text-xs font-bold uppercase text-red-600 transition-all hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-70 hover:cursor-pointer"
            >
              <RotateCcw size={15} />
              {isReturning ? "Creating..." : "Create Return"}
            </button>
          )}

          {!isViewMode && (
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-70 hover:cursor-pointer"
            >
              <Save size={16} />
              {saving ? "Saving..." : isEditMode ? "Update now" : "Save now"}
            </button>
          )}
        </div>
      </div>

      {errorMessage && (
        <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
          {errorMessage}
        </div>
      )}

      <div className="mx-auto grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
            <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
              <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
                <Package size={18} />
              </div>
              <div>
                <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                  Receipt Information
                </h3>
                <p className="text-xs text-slate-500">
                  Link a purchase order or create a manual goods receipt.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <SelectField
                label="Purchase Order"
                value={formData.purchaseOrderId}
                searchable
                options={poOptions.filter(
                  (po) => !formData.vendorId || po.vendorId === formData.vendorId,
                )}
                disabled={isViewMode || saving || isPurchaseOrderLinked}
                placeholder="Select PO"
                onChange={handlePoChange}
              />

              <Input
                label="GRN Date"
                type="date"
                value={formData.grnDate}
                onChange={(event) => handleChange("grnDate", event.target.value)}
                disabled={isViewMode || saving}
              />

              <SelectField
                label="Vendor"
                value={formData.vendorId}
                searchable
                options={vendorOptions}
                disabled={isViewMode || saving || isPurchaseOrderLinked}
                placeholder="Select Vendor"
                onChange={(value) => handleChange("vendorId", value)}
              />

              <SelectField
                label="Warehouse"
                value={formData.warehouseId}
                searchable
                options={warehouseOptions}
                disabled={isViewMode || saving || isPurchaseOrderLinked}
                placeholder="Select Warehouse"
                onChange={(value) => handleChange("warehouseId", value)}
              />
            </div>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
            <div className="mb-8 flex items-center justify-between gap-4 border-b border-slate-50 pb-4">
              <div className="flex items-center gap-2">
                <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
                  <Package size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                    Receipt Details
                  </h3>
                  <p className="text-xs text-slate-500">
                    Record received quantity, batch and serial information.
                  </p>
                </div>
              </div>

              {!isViewMode && !isPurchaseOrderLinked && (
                <button
                  type="button"
                  onClick={addDetailRow}
                  className="flex shrink-0 items-center gap-1.5 rounded-lg bg-accent-blue px-4 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-colors hover:bg-blue-700 hover:cursor-pointer"
                >
                  <Plus size={14} /> Add Item
                </button>
              )}
            </div>

            {formData.details.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/40 px-6 py-12 text-center">
                <Package className="mx-auto mb-3 text-slate-300" size={28} />
                <p className="text-sm font-semibold text-slate-500">No receipt items added.</p>
                <p className="mt-1 text-xs text-slate-400">
                  Select a purchase order or add an item manually.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {formData.details.map((row, index) => {
                  const productMeta = productTrackingMap[String(row.productId)];
                  const isBatchEnabled = productMeta ? productMeta.isBatchManaged : true;
                  const isBatchRequired = Boolean(productMeta?.isBatchManaged);
                  const productBatches = batchesList.filter(
                    (b) => String(b.productId) === String(row.productId) && b.active !== false,
                  );
                  const trimmedBatchNo = (row.batchNo || "").trim();
                  const conflictingBatch =
                    trimmedBatchNo &&
                    batchesList.find(
                      (b) =>
                        b.batchNo.trim().toLowerCase() === trimmedBatchNo.toLowerCase() &&
                        b.productId &&
                        String(b.productId) !== String(row.productId),
                    );
                  const matchedProductBatch =
                    trimmedBatchNo &&
                    productBatches.find(
                      (b) => b.batchNo.trim().toLowerCase() === trimmedBatchNo.toLowerCase(),
                    );

                  return (
                    <div
                      key={row.id || index}
                      className="rounded-2xl border border-slate-100 bg-slate-50/40 p-5"
                    >
                      <div className="mb-5 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <h4 className="text-xs font-black uppercase tracking-tight text-slate-700">
                            Receipt Line {index + 1}
                          </h4>
                          {productMeta?.isBatchManaged && (
                            <span className="rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10px] font-bold uppercase text-blue-700">
                              Batch Enabled
                            </span>
                          )}
                          {productMeta?.isSerialManaged && (
                            <span className="rounded-md border border-purple-200 bg-purple-50 px-2 py-0.5 text-[10px] font-bold uppercase text-purple-700">
                              Serial Enabled
                            </span>
                          )}
                        </div>

                        {!isViewMode && (
                          <button
                            type="button"
                            onClick={() => removeDetailRow(index)}
                            aria-label={`Delete receipt line ${index + 1}`}
                            title="Delete receipt line"
                            className="erp-delete-icon-button"
                          >
                            <Trash2 size={16} />
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                        <SelectField
                          label="Product"
                          value={row.productId}
                          searchable
                          options={productOptions}
                          disabled={isViewMode || saving || isPurchaseOrderLinked}
                          placeholder="Select Product"
                          onChange={(value) => handleDetailChange(index, "productId", value)}
                        />

                        {(variantsMap[row.productId]?.length > 0 || row.variantId || row.variant) && (
                          <SelectField
                            label="Variant"
                            value={row.variant || row.variantId || ""}
                            options={variantsMap[row.productId] || []}
                            disabled={isViewMode || saving || isPurchaseOrderLinked}
                            placeholder="Select Variant"
                            onChange={(value) => {
                              handleDetailChange(index, "variant", value);
                              handleDetailChange(index, "variantId", value);
                            }}
                          />
                        )}

                        <DetailInput
                          label="Quantity"
                          type="number"
                          step="0.01"
                          value={row.quantity}
                          disabled={isViewMode || saving}
                          onChange={(value) => handleDetailChange(index, "quantity", value)}
                        />

                        <SelectField
                          label={isBinManagedWarehouse ? "Bin / Location *" : "Bin / Location"}
                          value={isBinManagedWarehouse ? (row.locationId || "") : ""}
                          searchable
                          options={filteredLocationOptions}
                          disabled={isViewMode || saving || !formData.warehouseId || !isBinManagedWarehouse}
                          placeholder={
                            !formData.warehouseId
                              ? "Select warehouse first"
                              : isBinManagedWarehouse
                                ? "Select Bin / Location"
                                : "Not bin-managed"
                          }
                          onChange={(value) => handleDetailChange(index, "locationId", value)}
                        />

                        <div>
                          <DetailInput
                            label={isBatchRequired ? "Batch No *" : "Batch No"}
                            value={row.batchNo}
                            listId={isBatchEnabled && productBatches.length > 0 ? `batch-options-${index}` : undefined}
                            disabled={isViewMode || saving || !isBatchEnabled}
                            placeholder={isBatchEnabled ? "Enter or select batch no" : "Not batch-enabled"}
                            onChange={(value) => handleDetailChange(index, "batchNo", value)}
                          />
                          {isBatchEnabled && productBatches.length > 0 && (
                            <datalist id={`batch-options-${index}`}>
                              {productBatches.map((b) => (
                                <option key={b.id} value={b.batchNo}>
                                  {b.expiryDate ? `Exp: ${b.expiryDate}` : ""}
                                </option>
                              ))}
                            </datalist>
                          )}
                          {conflictingBatch && (
                            <p className="mt-1 text-[11px] font-medium text-red-600">
                              Batch belongs to another product ({conflictingBatch.product || conflictingBatch.productId})
                            </p>
                          )}
                          {!conflictingBatch && matchedProductBatch && (
                            <p className="mt-1 text-[11px] font-medium text-emerald-600">
                              Valid batch (ID #{matchedProductBatch.id})
                            </p>
                          )}
                        </div>

                        <DetailInput
                          label="Manufacture Date"
                          type="date"
                          value={row.manufactureDate}
                          disabled={isViewMode || saving || !isBatchEnabled}
                          onChange={(value) => handleDetailChange(index, "manufactureDate", value)}
                        />

                        <DetailInput
                          label="Expiry Date"
                          type="date"
                          value={row.expiryDate}
                          disabled={isViewMode || saving || !isBatchEnabled}
                          onChange={(value) => handleDetailChange(index, "expiryDate", value)}
                        />

                        <div className="md:col-span-3">
                          <SerialNumbersInput
                            value={row.serialNumbers}
                            disabled={isViewMode || saving}
                            required={Boolean(productMeta?.isSerialManaged)}
                            quantity={row.quantity}
                            productName={productMeta?.name || row.productName}
                            onChange={(value) => handleDetailChange(index, "serialNumbers", value)}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="mt-6 flex justify-end border-t border-slate-100 pt-5">
              <div className="min-w-52 rounded-xl bg-slate-50 px-5 py-3 text-right">
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                  Total Quantity
                </p>
                <p className="mt-1 text-lg font-bold text-slate-900">
                  {totalQuantity.toLocaleString()}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
            <div className="mb-6 flex items-center gap-2">
              <Package size={18} className="text-accent-blue" />
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                Receipt Setup
              </h3>
            </div>

            <div className="space-y-4">
              <SummaryItem label="Current Status">
                <span
                  className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold uppercase ${isPosted
                    ? "bg-emerald-50 text-emerald-600"
                    : "bg-amber-50 text-amber-600"
                    }`}
                >
                  {formData.status || "DRAFT"}
                </span>
              </SummaryItem>

              <SummaryItem label="GRN No" value={formData.grnNo || "Generated by backend"} />
              <SummaryItem
                label="Receipt Source"
                value={
                  isPurchaseOrderLinked
                    ? formData.purchaseOrderNo ||
                      poOptions.find((po) => po.value === String(formData.purchaseOrderId))?.label ||
                      `Purchase Order #${formData.purchaseOrderId}`
                    : "Manual Receipt"
                }
              />
              <SummaryItem
                label="Total Quantity"
                value={totalQuantity.toLocaleString()}
              />
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}

function SelectField({
  label,
  value,
  options,
  disabled,
  placeholder,
  onChange,

  searchable,
}: {
  label: string;
  value: string;
  options: InventorySelectOption[];
  disabled: boolean;
  placeholder: string;
  onChange: (value: string) => void;
  searchable?: boolean;
}) {
  return (
    <div>
      <label className="mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500">
        {label}
      </label>
      {searchable ? (
        <SearchableSelect
          value={value}
          disabled={disabled}
          onChange={(event) => onChange(event.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500"
        >
          <option value="">{placeholder}</option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
              {option.meta ? ` · ${option.meta}` : ""}
            </option>
          ))}
        </SearchableSelect>
      ) : (
        <select
          value={value}
          disabled={disabled}
          onChange={(event) => onChange(event.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500"
        >
          <option value="">{placeholder}</option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
              {option.meta ? ` · ${option.meta}` : ""}
            </option>
          ))}
        </select>
      )}
    </div>
  );
}

function DetailInput({
  label,
  value,
  disabled,
  type = "text",
  step,
  listId,
  placeholder,
  onChange,
}: {
  label: string;
  value: string;
  disabled: boolean;
  type?: React.HTMLInputTypeAttribute;
  step?: string;
  listId?: string;
  placeholder?: string;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500">
        {label}
      </label>
      <input
        type={type}
        step={step}
        list={listId}
        value={value}
        disabled={disabled}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500"
      />
    </div>
  );
}

function SummaryItem({
  label,
  value,
  children,
}: {
  label: string;
  value?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-4">
      <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">{label}</p>
      <div className="mt-1 text-sm font-bold text-slate-800">{children ?? value ?? "—"}</div>
    </div>
  );
}
