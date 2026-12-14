export interface GoodsReceiptDetailFormData {
  id: number;
  productId: string;
  variantId?: string;
  variant?: string;
  productName: string;
  quantity: string;
  unitCost: string;
  locationId?: string;
  batchId?: string;
  batchNo: string;
  manufactureDate: string;
  expiryDate: string;
  serialNumbers: string;
}

export interface GoodsReceiptRecord {
  id: string;
  grnNo: string;
  grnDate: string;
  vendor: string;
  vendorId?: string;
  warehouse: string;
  warehouseId?: string;
  purchaseOrderId?: string;
  purchaseOrderNo?: string;
  receiptType?: string;
  status: string;
  totalAmount: number;
}

export interface GoodsReceiptFormData {
  grnDate: string;
  vendorId: string;
  warehouseId: string;
  purchaseOrderId: string;
  purchaseOrderNo?: string;
  status: string;
  totalAmount: string;
  grnNo: string;
  details: GoodsReceiptDetailFormData[];
}

export interface GoodsReceiptPayloadDetail {
  productId?: number;
  product?: { id: number };
  variantId?: number;
  variant?: { id: number };
  quantity?: number;
  unitCost?: number;
  locationId?: number;
  location?: { id: number };
  batchId?: number;
  batch?: { id: number };
  batchNo?: string;
  manufactureDate?: string;
  expiryDate?: string;
  serialNumbers?: string[];
}

export interface GoodsReceiptPayload {
  grnNo?: string;
  grnDate?: string;
  vendorId?: number;
  vendor?: { id: number };
  warehouseId?: number;
  warehouse?: { id: number };
  purchaseOrderId?: number;
  purchaseOrder?: { id: number };
  details?: GoodsReceiptPayloadDetail[];
}
