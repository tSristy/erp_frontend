import type { InventoryListResponse } from "@/types/inventory/inventory";

export interface LandedCostVoucherRecord {
  id: string | number;
  voucherNo: string;
  postingDate: string;
  referenceNo: string;
  totalSecondaryCost: string;
  status: string;
}

export interface LandedCostVoucherFormData {
  voucherNo: string;
  postingDate: string;
  referenceNo: string;
  totalSecondaryCost: string;
  status: string;
}

export interface LandedCostVoucherPayload {
  voucherNo?: string;
  postingDate?: string;
  referenceNo?: string;
  totalSecondaryCost?: number;
}

export type LandedCostVoucherListResponse = InventoryListResponse<LandedCostVoucherRecord>;
