import type { PurchaseOrderDetailFormData } from "@/types/inventory/inventory";

export interface PurchaseOrderRecord {
  id: number;
  poNo: string | number;
  poDate: string | number;
  vendor: string | number;
  vendorId?: string | number;
  warehouse: string | number;
  warehouseId?: string | number;
  status: string | number;
  orderType?: string | number;
  expectedDeliveryDate?: string | number;
  workflowInstanceId?: number;
  totalAmount: string | number;
  taxAmount?: string | number;
  discountAmount?: string | number;
  currency?: string | number;
}

export interface PurchaseOrderPayloadDetailCost {
  costHeadId?: number;
  amount?: number;
  includedInInventoryCost?: boolean;
}

export interface PurchaseOrderPayloadDetail {
  productId?: number;
  variantId?: number;
  qty?: number;
  receivedQty?: number;
  returnedQty?: number;
  unitPrice?: number;
  discountAmount?: number;
  totalPrice?: number;
  costs?: PurchaseOrderPayloadDetailCost[];
}

export interface PurchaseOrderPayloadCost {
  costHeadId?: number;
  detailLineIndex?: number;
  accountingTreatment?: string;
  calculationBasis?: string;
  rate?: number;
  amount?: number;
  isVatInclusive?: boolean;
  includedInInventoryCost?: boolean;
  payableToVendor?: boolean;
  costVendorId?: number;
  remarks?: string;
}

export interface PurchaseOrderPayload {
  poNo?: string;
  poDate?: string;
  vendorId?: number;
  warehouseId?: number;
  status?: string;
  orderType?: string;
  expectedDeliveryDate?: string;
  workflowInstanceId?: number;
  totalAmount?: number;
  taxAmount?: number;
  discountAmount?: number;
  remarks?: string;
  currency?: string;
  exchangeRate?: number;
  letterOfCreditId?: number;
  details?: PurchaseOrderPayloadDetail[];
  costs?: PurchaseOrderPayloadCost[];
}

export type { PurchaseOrderDetailFormData };
