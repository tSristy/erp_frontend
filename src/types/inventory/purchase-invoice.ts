export interface PurchaseInvoiceRecord {
  id: string;
  invoiceNo: string;
  invoiceDate: string;
  vendor: string;
  vendorId?: string;
  totalAmount: number;
  status: string;
}

export interface PurchaseInvoiceFormData {
  invoiceNo: string;
  invoiceDate: string;
  vendorId: string;
  purchaseOrderId: string;
  goodsReceiptId: string;
  totalAmount: string;
  taxAmount: string;
  discountAmount: string;
  status: string;
  remarks: string;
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
  totalAmount?: number;
  taxAmount?: number;
  discountAmount?: number;
  status?: string;
  remarks?: string;
}
