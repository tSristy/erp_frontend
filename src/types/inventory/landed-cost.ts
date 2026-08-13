import type { InventoryListResponse } from "@/types/inventory/inventory";

export interface LandedCostVoucherRecord {
  id: string | number;
  voucherNo: string;
  postingDate: string;
  referenceNo: string;
  totalSecondaryCost: string;
  status: string;
}

export interface LandedCostDetailFormData {
  id?: string | number;
  costHead: string;
  amount: number | string;
  relatedInvoice?: string;
}

export interface LandedCostVoucherFormData {
  voucherNo: string;
  postingDate: string;
  referenceNo: string;
  goodsReceipt: string;
  totalSecondaryCost: string;
  status: string;
  details: LandedCostDetailFormData[];
}

export interface LandedCostVoucherPayload {
  voucherNo?: string;
  postingDate?: string;
  referenceNo?: string;
  goodsReceiptId?: number;
  totalSecondaryCost?: number;
  details?: Array<{
    id?: number;
    costHeadId: number;
    amount: number;
    relatedInvoiceId?: number;
  }>;
}

export type LandedCostVoucherListResponse = InventoryListResponse<LandedCostVoucherRecord>;
