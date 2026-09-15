import type { InventoryListResponse } from "./inventory";

export interface BrandRecord {
  id: string | number;
  name: string;
  code: string;
  active?: boolean;
}

export interface BrandFormData {
  name: string;
  code: string;
}

export interface BrandPayload {
  name: string;
  code: string;
}

export type BrandListResponse = InventoryListResponse<BrandRecord>;
