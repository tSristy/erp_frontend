export interface PurchaseInvoiceRecord {
  id: string;
  invoiceNo: string;
  invoiceDate: string;
  vendor: string;
  vendorId?: string;
  goodsReceiptId?: string;
  goodsReceiptIds?: string[];
  purchaseOrderId?: string;
  grnNo: string;
  poNo: string;
  totalAmount: number;
  status: string;
}

export interface PurchaseInvoiceDetailFormData {
  id: string | number;
  product: string;
  variant: string;
  variantId: string;
  quantity: string;
  unitPrice: string;
  lineTotal: string;
  goodsReceiptId?: string;
  goodsReceiptDetailId?: string;
  grnNo?: string;
}

export interface PurchaseInvoiceFormData {
  invoiceNo: string;
  invoiceDate: string;
  vendorId: string;
  purchaseOrderId: string;
  goodsReceiptId: string;
  goodsReceiptIds: string[];
  grnNo?: string;
  poNo?: string;
  totalAmount: string;
  taxAmount: string;
  discountAmount: string;
  status: string;
  remarks: string;
  details: PurchaseInvoiceDetailFormData[];
}

export interface PurchaseInvoiceDetailPayload {
  id?: number;
  product?: { id: number };
  variant?: { id: number };
  goodsReceipt?: { id: number };
  goodsReceiptDetail?: { id: number };
  quantity?: number;
  unitPrice?: number;
  lineTotal?: number;
}

export interface PurchaseInvoicePayload {
  invoiceNo?: string;
  invoiceDate?: string;
  vendorId?: number;
  vendor?: { id: number };
  purchaseOrderId?: number;
  purchaseOrder?: { id: number };
  goodsReceiptId?: number;
  goodsReceipt?: { id: number };
  goodsReceipts?: Array<{ id: number }>;
  totalAmount?: number;
  taxAmount?: number;
  discountAmount?: number;
  status?: string;
  remarks?: string;
  details?: PurchaseInvoiceDetailPayload[];
}
