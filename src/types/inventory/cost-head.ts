import type { InventoryListResponse } from "@/types/inventory/inventory";

export interface CostHeadRecord {
  id: string | number;
  code: string;
  name: string;
  type: string;
}

export interface CostHeadFormData {
  code: string;
  name: string;
  type: string;
}

export interface CostHeadPayload {
  code?: string;
  name?: string;
  type?: string;
}

export type CostHeadListResponse = InventoryListResponse<CostHeadRecord>;
