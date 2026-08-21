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
  routingId?: string;
  items: BomItemFormData[];
}

export const emptyBillOfMaterialFormData: BillOfMaterialFormData = {
  finishedGoodId: "",
  baseQuantity: "1",
  active: true,
  routingId: "",
  items: [],
};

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
  routingId?: string;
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
  routingId?: number;
  items: BomItemPayload[];
}

export type BillOfMaterialListResponse = InventoryListResponse<BillOfMaterialRecord>;
export type BillOfMaterialOption = InventorySelectOption;
