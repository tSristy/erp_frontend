"use client";
import SearchableSelect from "@/components/ui/SearchableSelect";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Package, Plus, RotateCcw, Save, Send, Trash2, Undo2 } from "lucide-react";
import { Input } from "@/components/ui/Input";
import type { InventorySelectOption } from "@/types/inventory/inventory";
import type { GoodsReceiptDetailFormData, GoodsReceiptFormData } from "@/types/inventory/goods-receipt";
import { buildGoodsReceiptPayload, createGoodsReceipt, createGoodsReceiptReturn, emptyGoodsReceiptFormData, getGoodsReceiptById, postGoodsReceipt, updateGoodsReceipt } from "@/services/inventory/goods-receipt-service";
import { fetchBusinessPartnerOptions } from "@/services/inventory/business-partner-service";
import { fetchProductOptions } from "@/services/inventory/product-service";
import { fetchPurchaseOrderOptions, getPurchaseOrderById } from "@/services/inventory/purchase-order-service";
import { fetchWarehouseOptions } from "@/services/inventory/warehouse-service";

type GoodsReceiptFormProps = {
  mode: "create" | "edit" | "view";
  id: string | null;
};

function createEmptyDetail(id = Date.now()): GoodsReceiptDetailFormData {
  return {
    id,
    productId: "",
    productName: "",
    quantity: "0",
    unitCost: "0",
    batchNo: "",
    manufactureDate: "",
    expiryDate: "",
    serialNumbers: "",
  };
}

export default function GoodsReceiptForm({ mode, id }: GoodsReceiptFormProps) {
  const router = useRouter();
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";

  const [formData, setFormData] = useState<GoodsReceiptFormData>(emptyGoodsReceiptFormData);
  const [loading, setLoading] = useState(Boolean(id && mode !== "create"));
  const [saving, setSaving] = useState(false);
  const [isPosting, setIsPosting] = useState(false);
  const [isReturning, setIsReturning] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const [poOptions, setPoOptions] = useState<InventorySelectOption[]>([]);
  const [vendorOptions, setVendorOptions] = useState<InventorySelectOption[]>([]);
  const [warehouseOptions, setWarehouseOptions] = useState<InventorySelectOption[]>([]);
  const [productOptions, setProductOptions] = useState<InventorySelectOption[]>([]);

  const pageTitle = useMemo(() => {
    if (isViewMode) return "View Goods Receipt";
    if (isEditMode) return "Edit Goods Receipt";
    return "Create New Goods Receipt";
  }, [isEditMode, isViewMode]);

  const receiptTotal = useMemo(
    () =>
      formData.details.reduce(
        (sum, row) => sum + (Number(row.quantity) || 0) * (Number(row.unitCost) || 0),
        0,
      ),
    [formData.details],
  );

  const isDraft = formData.status?.toUpperCase() === "DRAFT";
  const isPosted = formData.status?.toUpperCase() === "POSTED";
  const isPurchaseOrderLinked = Boolean(formData.purchaseOrderId);

  const loadData = async (receiptId: string, showLoader = true) => {
    try {
      if (showLoader) setLoading(true);
      setErrorMessage("");
      const data = await getGoodsReceiptById(receiptId);
      setFormData(data);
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
      const [purchaseOrders, vendors, warehouses, products] = await Promise.allSettled([
        fetchPurchaseOrderOptions(),
        fetchBusinessPartnerOptions(),
        fetchWarehouseOptions(),
        fetchProductOptions(),
      ]);

      if (cancelled) return;

      if (purchaseOrders.status === "fulfilled") setPoOptions(purchaseOrders.value);
      if (vendors.status === "fulfilled") setVendorOptions(vendors.value);
      if (warehouses.status === "fulfilled") setWarehouseOptions(warehouses.value);
      if (products.status === "fulfilled") setProductOptions(products.value);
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
    setFormData((previous) => ({ ...previous, [field]: value }));
  };

  const handlePoChange = async (poId: string) => {
    handleChange("purchaseOrderId", poId);

    if (!poId) {
      handleChange("details", []);
      return;
    }

    try {
      setErrorMessage("");
      const poData = await getPurchaseOrderById(poId);

      const details: GoodsReceiptDetailFormData[] = poData.details.map((detail, index) => ({
        id: Date.now() + index,
        productId: detail.product || "",
        productName: "",
        quantity: Math.max(
          Number(detail.orderedQty || 0) - Number(detail.receivedQty || 0),
          0,
        ).toString(),
        unitCost: detail.unitPrice || "0",
        batchNo: "",
        manufactureDate: "",
        expiryDate: "",
        serialNumbers: "",
      }));

      setFormData((previous) => ({
        ...previous,
        purchaseOrderId: poId,
        vendorId: poData.vendor || "",
        warehouseId: poData.warehouse || "",
        details,
      }));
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
    const newDetails = formData.details.map((detail, currentIndex) =>
      currentIndex === index ? { ...detail, [field]: value } : detail,
    );
    handleChange("details", newDetails);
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
      const payload = buildGoodsReceiptPayload(formData);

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

          {isViewMode && isDraft && id && (
            <button
              type="button"
              onClick={handlePost}
              disabled={isPosting}
              className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-70 hover:cursor-pointer"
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
                    Record received quantity, cost, batch and serial information.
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
                {formData.details.map((row, index) => (
                  <div
                    key={row.id || index}
                    className="rounded-2xl border border-slate-100 bg-slate-50/40 p-5"
                  >
                    <div className="mb-5 flex items-center justify-between">
                      <h4 className="text-xs font-black uppercase tracking-tight text-slate-700">
                        Receipt Line {index + 1}
                      </h4>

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

                      <DetailInput
                        label="Quantity"
                        type="number"
                        step="0.01"
                        value={row.quantity}
                        disabled={isViewMode || saving}
                        onChange={(value) => handleDetailChange(index, "quantity", value)}
                      />

                      <DetailInput
                        label="Unit Cost"
                        type="number"
                        step="0.01"
                        value={row.unitCost}
                        disabled={isViewMode || saving || isPurchaseOrderLinked}
                        onChange={(value) => handleDetailChange(index, "unitCost", value)}
                      />

                      <DetailInput
                        label="Batch No"
                        value={row.batchNo}
                        disabled={isViewMode || saving}
                        placeholder="Enter batch number"
                        onChange={(value) => handleDetailChange(index, "batchNo", value)}
                      />

                      <DetailInput
                        label="Manufacture Date"
                        type="date"
                        value={row.manufactureDate}
                        disabled={isViewMode || saving}
                        onChange={(value) => handleDetailChange(index, "manufactureDate", value)}
                      />

                      <DetailInput
                        label="Expiry Date"
                        type="date"
                        value={row.expiryDate}
                        disabled={isViewMode || saving}
                        onChange={(value) => handleDetailChange(index, "expiryDate", value)}
                      />

                      <div className="md:col-span-3">
                        <DetailInput
                          label="Serial Numbers"
                          value={row.serialNumbers}
                          disabled={isViewMode || saving}
                          placeholder="SN1, SN2, SN3..."
                          onChange={(value) => handleDetailChange(index, "serialNumbers", value)}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-6 flex justify-end border-t border-slate-100 pt-5">
              <div className="min-w-52 rounded-xl bg-slate-50 px-5 py-3 text-right">
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                  Receipt Total
                </p>
                <p className="mt-1 text-lg font-bold text-slate-900">
                  {receiptTotal.toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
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
                value={isPurchaseOrderLinked ? `Purchase Order #${formData.purchaseOrderId}` : "Manual Receipt"}
              />
              <SummaryItem
                label="Receipt Total"
                value={receiptTotal.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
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
  placeholder,
  onChange,
}: {
  label: string;
  value: string;
  disabled: boolean;
  type?: React.HTMLInputTypeAttribute;
  step?: string;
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
