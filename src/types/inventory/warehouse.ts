import type { InventoryListResponse, InventorySelectOption } from "@/types/inventory/inventory";

export interface WarehouseRecord {
  id: string | number;
  code: string;
  name: string;
  location: string;
  type?: string;
  warehouseCategory?: string;
  binManaged?: boolean;
  active: boolean;
}

export interface WarehouseFormData {
  code: string;
  name: string;
  shortName: string;
  type: string;
  warehouseCategory: string;
  active: boolean;
}

export interface WarehousePayload {
  code: string;
  name: string;
  shortName?: string;
  type?: string;
  warehouseCategory?: string;
  binManaged?: boolean;
  active: boolean;
}

export type WarehouseListResponse = InventoryListResponse<WarehouseRecord>;
export type WarehouseOption = InventorySelectOption;
