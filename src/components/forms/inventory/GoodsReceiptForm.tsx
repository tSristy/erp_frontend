"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Label } from "@/components/ui/Label";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/Table";
import { createGoodsReceipt, getGoodsReceiptById, updateGoodsReceipt, postGoodsReceipt, createGoodsReceiptReturn } from "@/services/inventory/goods-receipt-service";
import { fetchPurchaseOrders, inventorySelectOptions, findPurchaseOrderFormData } from "@/services/inventory/inventory-service";

type GoodsReceiptFormProps = {
  mode: "create" | "edit" | "view";
  id: string | null;
};

export default function GoodsReceiptForm({ mode, id }: GoodsReceiptFormProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [isPosting, setIsPosting] = useState(false);
  const [isReturning, setIsReturning] = useState(false);
  
  const [formData, setFormData] = useState<any>({
    grnDate: new Date().toISOString().split("T")[0],
    vendorId: "",
    warehouseId: "",
    purchaseOrderId: "",
    details: [],
    status: "DRAFT",
    totalAmount: 0,
    grnNo: "",
  });

  const [poList, setPoList] = useState<any[]>([]);

  useEffect(() => {
    // Load POs for dropdown (mocking with inventory-service for now, though it should be API)
    fetchPurchaseOrders({ page: 1, limit: 100 }).then(res => {
      setPoList(res.data);
    });

    if (mode !== "create" && id) {
      loadData(id);
    }
  }, [mode, id]);

  const loadData = async (receiptId: string) => {
    try {
      const data = await getGoodsReceiptById(receiptId);
      setFormData({
        grnDate: data.grnDate,
        vendorId: data.vendor?.id?.toString() || "",
        warehouseId: data.warehouse?.id?.toString() || "",
        purchaseOrderId: data.purchaseOrder?.id?.toString() || "",
        status: data.status,
        grnNo: data.grnNo,
        totalAmount: data.totalAmount,
        details: data.details.map((d: any) => ({
          productId: d.product?.id?.toString() || "",
          productName: d.product?.name || "",
          serialTracked: d.product?.serialTracked || false,
          batchTracked: d.product?.batchTracked || false,
          quantity: d.quantity,
          unitCost: d.unitCost,
          batchNo: d.batch?.batchNo || "",
          manufactureDate: d.batch?.manufactureDate || "",
          expiryDate: d.batch?.expiryDate || "",
          serialNumbers: d.serialNumbers ? d.serialNumbers.join(",") : "",
        }))
      });
    } catch (error) {
      console.error("Failed to load GRN", error);
    }
  };

  const handlePoChange = async (poId: string) => {
    handleChange("purchaseOrderId", poId);
    
    // Simulate loading PO details to populate rows.
    // In a real app, this should call the backend `api/purchase-orders/{poId}`.
    // Here we use findPurchaseOrderFormData from our mock.
    if (!poId) {
      handleChange("details", []);
      return;
    }

    try {
      const poData = findPurchaseOrderFormData(poId);
      if (poData) {
        handleChange("vendorId", poData.vendor.replace("BP-00", "")); // Very rough hack to map mock PO string to ID
        handleChange("warehouseId", "1"); // Hack for warehouse ID
        
        const details = poData.details.map(d => ({
          productId: d.product.replace("PRD-00", ""), // Hack mapping
          productName: `Product ${d.product}`,
          serialTracked: true, // Just for demo, you would fetch product details here to know
          batchTracked: true,
          quantity: parseInt(d.orderedQty) - parseInt(d.receivedQty),
          unitCost: parseFloat(d.unitPrice),
          batchNo: "",
          manufactureDate: "",
          expiryDate: "",
          serialNumbers: "",
        }));
        
        handleChange("details", details);
      }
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
      const payload = {
        grnDate: formData.grnDate,
        vendorId: parseInt(formData.vendorId),
        warehouseId: parseInt(formData.warehouseId),
        purchaseOrderId: formData.purchaseOrderId ? parseInt(formData.purchaseOrderId) : null,
        details: formData.details.map((d: any) => ({
          productId: parseInt(d.productId),
          quantity: parseFloat(d.quantity),
          unitCost: parseFloat(d.unitCost),
          batchNo: d.batchNo || null,
          manufactureDate: d.manufactureDate || null,
          expiryDate: d.expiryDate || null,
          serialNumbers: d.serialNumbers ? d.serialNumbers.split(",").map((s: string) => s.trim()).filter(Boolean) : null,
        }))
      };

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
      router.push(`/inventory/goodsreceipt/manage?mode=edit&id=${res.id}`);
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
    <Card className="max-w-6xl mx-auto">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>
          {mode === "create" ? "Create Goods Receipt" : mode === "edit" ? "Edit Goods Receipt" : "View Goods Receipt"}
          {formData.grnNo && ` - ${formData.grnNo}`}
          <span className={`ml-4 text-sm px-2 py-1 rounded ${formData.status === 'POSTED' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
            {formData.status}
          </span>
        </CardTitle>
        <div className="space-x-2">
          {mode === "view" && isDraft && (
            <Button variant="outline" onClick={() => router.push(`/inventory/goodsreceipt/manage?mode=edit&id=${id}`)}>Edit</Button>
          )}
          {isView && isDraft && (
            <Button onClick={handlePost} disabled={isPosting}>{isPosting ? "Posting..." : "Post"}</Button>
          )}
          {isView && formData.status === "POSTED" && (
            <Button onClick={handleReturn} disabled={isReturning} variant="destructive">Create Return</Button>
          )}
        </div>
      </CardHeader>
      
      <CardContent>
        <form id="grn-form" onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-2">
              <Label>Purchase Order</Label>
              <Select 
                value={formData.purchaseOrderId} 
                onChange={(e) => handlePoChange(e.target.value)}
                disabled={isView || formData.details.length > 0}
              >
                <option value="">Select PO...</option>
                {poList.map(po => (
                  <option key={po.id} value={po.id}>{po.poNo}</option>
                ))}
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label>GRN Date</Label>
              <Input 
                type="date" 
                value={formData.grnDate} 
                onChange={(e) => handleChange("grnDate", e.target.value)} 
                disabled={isView}
                required
              />
            </div>
            
            <div className="space-y-2">
              <Label>Vendor ID</Label>
              <Input 
                type="number"
                value={formData.vendorId}
                onChange={(e) => handleChange("vendorId", e.target.value)}
                disabled={isView || !!formData.purchaseOrderId}
                required
              />
            </div>

            <div className="space-y-2">
              <Label>Warehouse ID</Label>
              <Input 
                type="number"
                value={formData.warehouseId}
                onChange={(e) => handleChange("warehouseId", e.target.value)}
                disabled={isView || !!formData.purchaseOrderId}
                required
              />
            </div>
          </div>

          <div className="pt-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-medium">Receipt Details</h3>
              {!isView && (
                <Button type="button" variant="outline" size="sm" onClick={addDetailRow}>Add Item</Button>
              )}
            </div>
            
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product ID</TableHead>
                    <TableHead>Quantity</TableHead>
                    <TableHead>Unit Cost</TableHead>
                    <TableHead>Batch Info</TableHead>
                    <TableHead>Serials (comma separated)</TableHead>
                    {!isView && <TableHead className="w-[50px]"></TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {formData.details.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                        No items added. Select a PO or add manually.
                      </TableCell>
                    </TableRow>
                  ) : formData.details.map((row: any, index: number) => (
                    <TableRow key={index}>
                      <TableCell>
                        <Input 
                          type="number"
                          value={row.productId} 
                          onChange={(e) => handleDetailChange(index, "productId", e.target.value)}
                          disabled={isView || !!formData.purchaseOrderId}
                          required
                          placeholder="Product ID"
                        />
                      </TableCell>
                      <TableCell>
                        <Input 
                          type="number" 
                          step="0.01"
                          value={row.quantity} 
                          onChange={(e) => handleDetailChange(index, "quantity", e.target.value)}
                          disabled={isView}
                          required
                          className="w-24"
                        />
                      </TableCell>
                      <TableCell>
                        <Input 
                          type="number" 
                          step="0.01"
                          value={row.unitCost} 
                          onChange={(e) => handleDetailChange(index, "unitCost", e.target.value)}
                          disabled={isView || !!formData.purchaseOrderId}
                          required
                          className="w-24"
                        />
                      </TableCell>
                      <TableCell>
                        <div className="space-y-2">
                          <Input 
                            placeholder="Batch No"
                            value={row.batchNo} 
                            onChange={(e) => handleDetailChange(index, "batchNo", e.target.value)}
                            disabled={isView}
                          />
                          <div className="flex gap-2">
                            <Input 
                              type="date"
                              title="Manufacture Date"
                              value={row.manufactureDate} 
                              onChange={(e) => handleDetailChange(index, "manufactureDate", e.target.value)}
                              disabled={isView}
                              className="text-xs"
                            />
                            <Input 
                              type="date"
                              title="Expiry Date"
                              value={row.expiryDate} 
                              onChange={(e) => handleDetailChange(index, "expiryDate", e.target.value)}
                              disabled={isView}
                              className="text-xs"
                            />
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Input 
                          placeholder="SN1, SN2..."
                          value={row.serialNumbers} 
                          onChange={(e) => handleDetailChange(index, "serialNumbers", e.target.value)}
                          disabled={isView}
                        />
                      </TableCell>
                      {!isView && (
                        <TableCell>
                          <Button type="button" variant="ghost" size="sm" onClick={() => removeDetailRow(index)} className="text-red-500">✕</Button>
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            
            <div className="flex justify-end mt-4">
              <div className="text-xl font-bold">
                Total: ${formData.details.reduce((sum: number, r: any) => sum + (parseFloat(r.quantity || 0) * parseFloat(r.unitCost || 0)), 0).toFixed(2)}
              </div>
            </div>
          </div>
        </form>
      </CardContent>
      
      {!isView && (
        <CardFooter className="flex justify-end space-x-2">
          <Button type="button" variant="outline" onClick={() => router.back()}>Cancel</Button>
          <Button type="submit" form="grn-form" disabled={loading}>
            {loading ? "Saving..." : "Save GRN"}
          </Button>
        </CardFooter>
      )}
    </Card>
  );
}
