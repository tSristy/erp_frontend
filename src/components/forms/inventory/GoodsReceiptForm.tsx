"use client";

import React, { useEffect, useState } from "react";
import type { InventorySelectOption } from "@/types/inventory/inventory";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/Input";
import { buildGoodsReceiptPayload, createGoodsReceipt, emptyGoodsReceiptFormData, getGoodsReceiptById, updateGoodsReceipt, postGoodsReceipt, createGoodsReceiptReturn } from "@/services/inventory/goods-receipt-service";
import { inventorySelectOptions } from "@/services/inventory/inventory-service";
import { fetchBusinessPartnerOptions } from "@/services/inventory/business-partner-service";
import { fetchProductOptions } from "@/services/inventory/product-service";
import { fetchPurchaseOrderOptions, getPurchaseOrderById } from "@/services/inventory/purchase-order-service";
import { fetchWarehouseOptions } from "@/services/inventory/warehouse-service";

type GoodsReceiptFormProps = {
  mode: "create" | "edit" | "view";
  id: string | null;
};

export default function GoodsReceiptForm({ mode, id }: GoodsReceiptFormProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [isPosting, setIsPosting] = useState(false);
  const [isReturning, setIsReturning] = useState(false);
  
  const [formData, setFormData] = useState<any>(emptyGoodsReceiptFormData);

  const [poOptions, setPoOptions] = useState<InventorySelectOption[]>([]);
  const [vendorOptions, setVendorOptions] = useState<InventorySelectOption[]>(inventorySelectOptions.businessPartners);
  const [warehouseOptions, setWarehouseOptions] = useState<InventorySelectOption[]>(inventorySelectOptions.warehouses);
  const [productOptions, setProductOptions] = useState<InventorySelectOption[]>(inventorySelectOptions.products);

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
      loadData(id);
    }

    return () => {
      cancelled = true;
    };
  }, [mode, id]);

  const loadData = async (receiptId: string) => {
    try {
      const data = await getGoodsReceiptById(receiptId);
      setFormData(data);
    } catch (error) {
      console.error("Failed to load GRN", error);
    }
  };

  const handlePoChange = async (poId: string) => {
    handleChange("purchaseOrderId", poId);
    
    if (!poId) {
      handleChange("details", []);
      return;
    }

    try {
      const poData = await getPurchaseOrderById(poId);

      handleChange("vendorId", poData.vendor || "");
      handleChange("warehouseId", poData.warehouse || "");

      const details = poData.details.map((d: any) => ({
        productId: d.product || "",
        productName: "",
        serialTracked: false,
        batchTracked: false,
        quantity: Math.max(Number(d.orderedQty || 0) - Number(d.receivedQty || 0), 0).toString(),
        unitCost: d.unitPrice || "0",
        batchNo: "",
        manufactureDate: "",
        expiryDate: "",
        serialNumbers: "",
      }));

      handleChange("details", details);
    } catch (error) {
      console.error("Failed to load PO details", error);
    }
  };

  const handleChange = (field: string, value: any) => {
    setFormData((prev: any) => ({ ...prev, [field]: value }));
  };

  const handleDetailChange = (index: number, field: string, value: any) => {
    const newDetails = [...formData.details];
    newDetails[index] = { ...newDetails[index], [field]: value };
    handleChange("details", newDetails);
  };

  const addDetailRow = () => {
    handleChange("details", [
      ...formData.details,
      {
        productId: "",
        productName: "",
        serialTracked: false,
        batchTracked: false,
        quantity: 0,
        unitCost: 0,
        batchNo: "",
        manufactureDate: "",
        expiryDate: "",
        serialNumbers: "",
      },
    ]);
  };

  const removeDetailRow = (index: number) => {
    const newDetails = formData.details.filter((_: any, i: number) => i !== index);
    handleChange("details", newDetails);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = buildGoodsReceiptPayload(formData);

      if (mode === "create") {
        await createGoodsReceipt(payload);
      } else if (mode === "edit" && id) {
        await updateGoodsReceipt(id, payload);
      }
      
      router.push("/inventory/goodsreceipt");
    } catch (error) {
      console.error("Failed to save GRN", error);
      alert("Failed to save Goods Receipt");
    } finally {
      setLoading(false);
    }
  };

  const handlePost = async () => {
    if (!id) return;
    setIsPosting(true);
    try {
      await postGoodsReceipt(id);
      loadData(id);
      alert("Posted successfully!");
    } catch (error) {
      console.error("Failed to post", error);
      alert("Failed to post Goods Receipt");
    } finally {
      setIsPosting(false);
    }
  };

  const handleReturn = async () => {
    if (!id) return;
    setIsReturning(true);
    try {
      const res = await createGoodsReceiptReturn(id);
      router.push(`/inventory/goodsreceipt/${res.id}?mode=edit`);
    } catch (error) {
      console.error("Failed to create return", error);
      alert("Failed to create return GRN");
    } finally {
      setIsReturning(false);
    }
  };

  const isView = mode === "view";
  const isDraft = formData.status === "DRAFT";

  return (
    <div className="min-h-screen bg-slate-50/50 p-10 font-sans">
      <div className="mx-auto max-w-6xl">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            {mode === "create" ? "Create Goods Receipt" : mode === "edit" ? "Edit Goods Receipt" : "View Goods Receipt"}
            {formData.grnNo && ` - ${formData.grnNo}`}
            <span className={`ml-4 text-sm px-2 py-1 rounded ${formData.status === 'POSTED' ? 'bg-green-100 text-green-800' : 'bg-slate-200 text-slate-800'}`}>
              {formData.status}
            </span>
          </h1>
          <div className="flex space-x-3">
            {mode === "view" && isDraft && (
              <button 
                type="button"
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                onClick={() => router.push(`/inventory/goodsreceipt/${id}?mode=edit`)}
              >
                Edit
              </button>
            )}
            {isView && isDraft && (
              <button 
                type="button"
                className="rounded-xl bg-accent-blue px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                onClick={handlePost} 
                disabled={isPosting}
              >
                {isPosting ? "Posting..." : "Post"}
              </button>
            )}
            {isView && formData.status === "POSTED" && (
              <button 
                type="button"
                className="rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                onClick={handleReturn} 
                disabled={isReturning}
              >
                Create Return
              </button>
            )}
          </div>
        </div>

        <form id="grn-form" onSubmit={handleSubmit} className="space-y-8">
          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
            <h2 className="mb-6 text-sm font-bold uppercase tracking-wider text-slate-900">
              General Information
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="space-y-2">
                <label className="block text-sm font-semibold text-slate-700">Purchase Order</label>
                <select 
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-2.5 text-sm outline-none transition-all focus:border-accent-blue focus:bg-white"
                  value={formData.purchaseOrderId} 
                  onChange={(e) => handlePoChange(e.target.value)}
                  disabled={isView || formData.details.length > 0}
                >
                  <option value="">Select PO...</option>
                  {poOptions.map((po) => (
                    <option key={po.value} value={po.value}>{po.label}{po.meta ? ` · ${po.meta}` : ""}</option>
                  ))}
                </select>
              </div>
              
              <Input 
                label="GRN Date"
                type="date" 
                value={formData.grnDate} 
                onChange={(e) => handleChange("grnDate", e.target.value)} 
                disabled={isView}
              />
              
              <div className="space-y-2">
                <label className="block text-sm font-semibold text-slate-700">Vendor</label>
                <select
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-2.5 text-sm outline-none transition-all focus:border-accent-blue focus:bg-white"
                  value={formData.vendorId}
                  onChange={(e) => handleChange("vendorId", e.target.value)}
                  disabled={isView || !!formData.purchaseOrderId}
                >
                  <option value="">Select Vendor...</option>
                  {vendorOptions.map((vendor) => (
                    <option key={vendor.value} value={vendor.value}>{vendor.label}{vendor.meta ? ` · ${vendor.meta}` : ""}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-semibold text-slate-700">Warehouse</label>
                <select
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-2.5 text-sm outline-none transition-all focus:border-accent-blue focus:bg-white"
                  value={formData.warehouseId}
                  onChange={(e) => handleChange("warehouseId", e.target.value)}
                  disabled={isView || !!formData.purchaseOrderId}
                >
                  <option value="">Select Warehouse...</option>
                  {warehouseOptions.map((warehouse) => (
                    <option key={warehouse.value} value={warehouse.value}>{warehouse.label}{warehouse.meta ? ` · ${warehouse.meta}` : ""}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900">
                Receipt Details
              </h2>
              {!isView && (
                <button 
                  type="button" 
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                  onClick={addDetailRow}
                >
                  + Add Item
                </button>
              )}
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-600">
                <thead className="border-b border-slate-200 bg-slate-50/50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Product</th>
                    <th className="px-4 py-3 font-semibold">Quantity</th>
                    <th className="px-4 py-3 font-semibold">Unit Cost</th>
                    <th className="px-4 py-3 font-semibold">Batch Info</th>
                    <th className="px-4 py-3 font-semibold">Serials (comma separated)</th>
                    {!isView && <th className="px-4 py-3 w-[50px]"></th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {formData.details.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center text-slate-400 py-8">
                        No items added. Select a PO or add manually.
                      </td>
                    </tr>
                  ) : formData.details.map((row: any, index: number) => (
                    <tr key={index} className="hover:bg-slate-50/50">
                      <td className="p-2">
                        <select
                          className="w-full rounded-lg border border-slate-200 px-3 py-2 outline-none focus:border-accent-blue"
                          value={row.productId}
                          onChange={(e) => handleDetailChange(index, "productId", e.target.value)}
                          disabled={isView || !!formData.purchaseOrderId}
                          required
                        >
                          <option value="">Select Product</option>
                          {productOptions.map((product) => (
                            <option key={product.value} value={product.value}>{product.label}{product.meta ? ` · ${product.meta}` : ""}</option>
                          ))}
                        </select>
                      </td>
                      <td className="p-2">
                        <input 
                          type="number" 
                          step="0.01"
                          className="w-24 rounded-lg border border-slate-200 px-3 py-2 outline-none focus:border-accent-blue"
                          value={row.quantity} 
                          onChange={(e) => handleDetailChange(index, "quantity", e.target.value)}
                          disabled={isView}
                          required
                        />
                      </td>
                      <td className="p-2">
                        <input 
                          type="number" 
                          step="0.01"
                          className="w-24 rounded-lg border border-slate-200 px-3 py-2 outline-none focus:border-accent-blue"
                          value={row.unitCost} 
                          onChange={(e) => handleDetailChange(index, "unitCost", e.target.value)}
                          disabled={isView || !!formData.purchaseOrderId}
                          required
                        />
                      </td>
                      <td className="p-2 space-y-2">
                        <input 
                          className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs outline-none focus:border-accent-blue"
                          placeholder="Batch No"
                          value={row.batchNo} 
                          onChange={(e) => handleDetailChange(index, "batchNo", e.target.value)}
                          disabled={isView}
                        />
                        <div className="flex gap-2">
                          <input 
                            type="date"
                            title="Manufacture Date"
                            className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-[10px] outline-none focus:border-accent-blue"
                            value={row.manufactureDate} 
                            onChange={(e) => handleDetailChange(index, "manufactureDate", e.target.value)}
                            disabled={isView}
                          />
                          <input 
                            type="date"
                            title="Expiry Date"
                            className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-[10px] outline-none focus:border-accent-blue"
                            value={row.expiryDate} 
                            onChange={(e) => handleDetailChange(index, "expiryDate", e.target.value)}
                            disabled={isView}
                          />
                        </div>
                      </td>
                      <td className="p-2">
                        <input 
                          className="w-full rounded-lg border border-slate-200 px-3 py-2 outline-none focus:border-accent-blue"
                          placeholder="SN1, SN2..."
                          value={row.serialNumbers} 
                          onChange={(e) => handleDetailChange(index, "serialNumbers", e.target.value)}
                          disabled={isView}
                        />
                      </td>
                      {!isView && (
                        <td className="p-2 text-center">
                          <button 
                            type="button" 
                            onClick={() => removeDetailRow(index)} 
                            className="text-red-500 hover:text-red-700 font-bold"
                          >
                            ✕
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            
            <div className="flex justify-end mt-6 pt-4 border-t border-slate-200">
              <div className="text-xl font-bold text-slate-900">
                Total: ${formData.details.reduce((sum: number, r: any) => sum + (parseFloat(r.quantity || 0) * parseFloat(r.unitCost || 0)), 0).toFixed(2)}
              </div>
            </div>
          </div>

          {!isView && (
            <div className="flex items-center justify-end gap-4">
              <button 
                type="button" 
                className="rounded-xl border border-slate-200 bg-white px-6 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                onClick={() => router.back()}
              >
                Cancel
              </button>
              <button 
                type="submit" 
                className="rounded-xl bg-accent-blue px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                disabled={loading}
              >
                {loading ? "Saving..." : "Save GRN"}
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
