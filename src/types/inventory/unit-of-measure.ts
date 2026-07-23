import type { InventoryListResponse } from "./inventory";

export interface UnitOfMeasureRecord {
  id: string | number;
  code: string;
  name: string;
  active: boolean;
}

export interface UnitOfMeasureFormData {
  code: string;
  name: string;
  active: boolean;
}

export interface UnitOfMeasurePayload {
  code: string;
  name: string;
  active: boolean;
}

export type UnitOfMeasureListResponse = InventoryListResponse<UnitOfMeasureRecord>;
