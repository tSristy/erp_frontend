import type { InventoryListResponse, InventorySelectOption } from "@/types/inventory/inventory";

export type ManufacturingOrderStatus =
  | "PLANNED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED";

export interface ManufacturingOrderFormData {
  id?: string | number;
  orderNo: string;
  orderDate: string;
  finishedGoodId: string;
  finishedGoodName?: string;
  finishedGoodSku?: string;
  bomId: string;
  bomLabel?: string;
  bomCode?: string;
  productionWarehouseId: string;
  productionWarehouseName?: string;
  productionWarehouseCode?: string;
  plannedQuantity: string;
  producedQuantity: string;
  status: ManufacturingOrderStatus;
}

export interface ManufacturingOrderRecord {
  id: string | number;
  orderNo: string;
  orderDate: string;
  finishedGoodId: string;
  finishedGoodName: string;
  finishedGoodSku: string;
  bomId: string;
  bomLabel: string;
  bomCode: string;
  productionWarehouseId: string;
  productionWarehouseName: string;
  productionWarehouseCode: string;
  plannedQuantity: number | null;
  producedQuantity: number | null;
  status: ManufacturingOrderStatus;
}

export interface ManufacturingOrderPayload {
  orderNo: string;
  orderDate: string;
  finishedGoodId: number;
  bomId: number;
  productionWarehouseId: number;
  plannedQuantity: number;
  producedQuantity: number;
  status: ManufacturingOrderStatus;
}

export interface ManufacturingBomOption extends InventorySelectOption {
  bomCode?: string;
  finishedGoodId: string;
  finishedGoodName?: string;
  finishedGoodSku?: string;
}

export interface ManufacturingOrderDependencies {
  finishedGoods: InventorySelectOption[];
  boms: ManufacturingBomOption[];
  warehouses: InventorySelectOption[];
}

export type ManufacturingOrderListResponse = InventoryListResponse<ManufacturingOrderRecord>;
