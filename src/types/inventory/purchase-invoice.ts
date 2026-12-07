import type { PurchaseCostFormData } from "@/utils/purchase-costs";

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
  discountAmount?: string;
  lineTotal: string;
  vatRate?: string;
  isVatInclusive?: boolean;
  vatTotal?: string;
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
  subTotal: string;
  vatTotal: string;
  taxAmount: string;
  discountAmount: string;
  totalAmount: string;
  vdsRate: string;
  vdsAmount: string;
  tdsRate: string;
  tdsAmount: string;
  netPayableAmount: string;
  mushak63No: string;
  mushak63Date: string;
  vdsCertificateNo: string;
  vdsCertificateDate: string;
  tdsCertificateNo: string;
  status: string;
  remarks: string;
  details: PurchaseInvoiceDetailFormData[];
  costs?: PurchaseCostFormData[];
}

export interface PurchaseInvoiceCostPayload {
  costHead?: { id: number };
  detailLineIndex?: number;
  accountingTreatment?: string;
  calculationBasis?: string;
  rate?: number;
  amount?: number;
  isVatInclusive?: boolean;
  includedInInventoryCost?: boolean;
  payableToVendor?: boolean;
  costVendor?: { id: number };
  isEstimated?: boolean;
  remarks?: string;
}

export interface PurchaseInvoiceDetailPayload {
  id?: number;
  product?: { id: number };
  variant?: { id: number };
  goodsReceipt?: { id: number };
  goodsReceiptDetail?: { id: number };
  quantity?: number;
  unitPrice?: number;
  discountAmount?: number;
  lineTotal?: number;
  vatRate?: number;
  isVatInclusive?: boolean;
  vatTotal?: number;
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
  subTotal?: number;
  vatTotal?: number;
  totalAmount?: number;
  taxAmount?: number;
  discountAmount?: number;
  vdsRate?: number;
  vdsAmount?: number;
  tdsRate?: number;
  tdsAmount?: number;
  netPayableAmount?: number;
  mushak63No?: string | null;
  mushak63Date?: string | null;
  vdsCertificateNo?: string | null;
  vdsCertificateDate?: string | null;
  tdsCertificateNo?: string | null;
  status?: string;
  remarks?: string;
  details?: PurchaseInvoiceDetailPayload[];
  costs?: PurchaseInvoiceCostPayload[];
}
