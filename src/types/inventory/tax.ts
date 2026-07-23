import type { InventoryListResponse } from "./inventory";

export interface TaxRecord {
  id: string | number;
  name: string;
  rate: string | number;
  active?: boolean;
}

export interface TaxFormData {
  name: string;
  rate: string;
}

export interface TaxPayload {
  name: string;
  rate: number;
}

export type TaxListResponse = InventoryListResponse<TaxRecord>;
