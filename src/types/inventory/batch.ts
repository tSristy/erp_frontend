import type { InventoryListResponse } from "./inventory";

export interface BatchRecord {
  id: string | number;
  batchNo: string;
  product: string;
  productId?: string;
  manufactureDate: string;
  expiryDate: string;
  active: boolean;
}

export interface BatchFormData {
  batchNo: string;
  product: string;
  productId?: string;
  manufactureDate: string;
  expiryDate: string;
  active: boolean;
}

export interface BatchPayload {
  batchNo: string;
  product: string | { id: number } | null;
  manufactureDate: string | null;
  expiryDate: string | null;
  active: boolean;
}

export type BatchListResponse = InventoryListResponse<BatchRecord>;
