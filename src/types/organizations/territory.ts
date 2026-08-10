import type { InventoryListResponse } from "@/types/inventory/inventory";

export interface TerritoryRecord {
  id: string | number;
  code: string;
  name: string;
  salesType: string;
  territoryManagerId: string | number | null;
  territoryManagerName?: string;
  areaId: string | number | null;
  areaName?: string;
  active: boolean;
}

export interface TerritoryFormData {
  code: string;
  name: string;
  salesType: string;
  territoryManagerId: string;
  areaId: string;
  active: boolean;
}

export interface TerritoryPayload {
  code: string;
  name: string;
  salesType: string | null;
  territoryManagerId: number | null;
  areaId: number | null;
  active: boolean;
}

export type TerritoryListResponse = InventoryListResponse<TerritoryRecord>;
