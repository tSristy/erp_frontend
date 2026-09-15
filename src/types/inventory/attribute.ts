import type { InventoryListResponse } from "./inventory";

export interface AttributeRecord {
  id: string | number;
  name: string;
  code: string;
}

export interface AttributeFormData {
  name: string;
  code: string;
}

export interface AttributePayload {
  name: string;
  code: string;
}

export type AttributeListResponse = InventoryListResponse<AttributeRecord>;
