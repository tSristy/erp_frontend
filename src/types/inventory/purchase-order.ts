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
  totalAmount: string | number;
  taxAmount?: string | number;
  discountAmount?: string | number;
  currency?: string | number;
}

export interface PurchaseOrderPayloadDetailCost {
  costHead?: { id: number };
  amount?: number;
  includedInInventoryCost?: boolean;
}

export interface PurchaseOrderPayloadDetail {
  product?: { id: number };
  orderedQty?: number;
  receivedQty?: number;
  returnedQty?: number;
  unitPrice?: number;
  totalPrice?: number;
  costs?: PurchaseOrderPayloadDetailCost[];
}

export interface PurchaseOrderPayload {
  poNo?: string;
  poDate?: string;
  vendor?: { id: number };
  warehouse?: { id: number };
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
  letterOfCredit?: string | { id: number };
  details?: PurchaseOrderPayloadDetail[];
}

export type { PurchaseOrderDetailFormData };
