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
  batchId?: string;
  routingId?: string;
  serialNumbers: string[];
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
  status: string;
  batchId?: string;
  routingId?: string;
  serialNumbers: string[];
}

export const emptyManufacturingOrderFormData: ManufacturingOrderFormData = {
  orderNo: "",
  orderDate: new Date().toISOString().split("T")[0],
  finishedGoodId: "",
  bomId: "",
  productionWarehouseId: "",
  plannedQuantity: "1",
  producedQuantity: "0",
  status: "PLANNED",
  batchId: "",
  routingId: "",
  serialNumbers: [],
};

export interface ManufacturingOrderPayload {
  orderNo: string;
  orderDate: string;
  finishedGoodId: number;
  bomId: number;
  productionWarehouseId: number;
  plannedQuantity: number;
  producedQuantity: number;
  status: ManufacturingOrderStatus;
  routingId?: number;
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
  routings: InventorySelectOption[];
}

export type ManufacturingOrderListResponse = InventoryListResponse<ManufacturingOrderRecord>;
