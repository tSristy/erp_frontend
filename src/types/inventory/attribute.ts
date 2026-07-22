import type { InventoryListResponse } from "./inventory";

export interface AttributeRecord {
  id: string | number;
  name: string;
}

export interface AttributeFormData {
  name: string;
}

export interface AttributePayload {
  name: string;
}

export type AttributeListResponse = InventoryListResponse<AttributeRecord>;
