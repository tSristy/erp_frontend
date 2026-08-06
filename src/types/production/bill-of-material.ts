import type { InventoryListResponse, InventorySelectOption } from "@/types/inventory/inventory";

export interface BomItemFormData {
  id?: string | number;
  clientKey: string;
  rawMaterialId: string;
  rawMaterialName?: string;
  rawMaterialSku?: string;
  quantity: string;
}

export interface BillOfMaterialFormData {
  id?: string | number;
  finishedGoodId: string;
  finishedGoodName?: string;
  finishedGoodSku?: string;
  baseQuantity: string;
  active: boolean;
  items: BomItemFormData[];
}

export interface BillOfMaterialRecord {
  id: string | number;
  bomName: string;
  bomCode: string;
  displayName: string;
  finishedGoodId: string;
  finishedGoodName: string;
  finishedGoodSku: string;
  baseQuantity: number | null;
  active: boolean;
  itemCount: number | null;
}

export interface BomItemPayload {
  id?: number;
  rawMaterialId: number;
  quantity: number;
}

export interface BillOfMaterialPayload {
  finishedGoodId: number;
  baseQuantity: number;
  active: boolean;
  items: BomItemPayload[];
}

export type BillOfMaterialListResponse = InventoryListResponse<BillOfMaterialRecord>;
export type BillOfMaterialOption = InventorySelectOption;
