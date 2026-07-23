import type { InventoryListResponse } from "./inventory";

export interface BrandRecord {
  id: string | number;
  name: string;
  code?: string;
  active?: boolean;
}

export interface BrandFormData {
  name: string;
}

export interface BrandPayload {
  name: string;
}

export type BrandListResponse = InventoryListResponse<BrandRecord>;
