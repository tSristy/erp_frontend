import type { InventoryListResponse, InventorySelectOption } from "@/types/inventory/inventory";

export type ManufacturingOrderStatus =
  | "PLANNED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED";

export type ManufacturingQcStatus =
  | "PENDING"
  | "PASSED"
  | "PARTIALLY_PASSED"
  | "FAILED";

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
  sourceLocationId?: string;
  sourceLocationCode?: string;
  sourceLocationName?: string;
  destinationLocationId?: string;
  destinationLocationCode?: string;
  destinationLocationName?: string;
  plannedQuantity: string;
  producedQuantity: string;
  status: ManufacturingOrderStatus;
  batchId?: string;
  batchNo?: string;
  routingId?: string;
  isSerialManaged?: boolean;
  isBatchManaged?: boolean;
  serialNumbers: string[];
  qcStatus?: ManufacturingQcStatus;
  qcInspectorId?: string;
  qcPassedQuantity?: string;
  qcRejectedQuantity?: string;
  qcNotes?: string;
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
  sourceLocationId?: string;
  sourceLocationCode?: string;
  sourceLocationName?: string;
  destinationLocationId?: string;
  destinationLocationCode?: string;
  destinationLocationName?: string;
  plannedQuantity: number | null;
  producedQuantity: number | null;
  status: ManufacturingOrderStatus;
  batchId?: string;
  batchNo?: string;
  routingId?: string;
  isSerialManaged?: boolean;
  isBatchManaged?: boolean;
  serialNumbers: string[];
  qcStatus: ManufacturingQcStatus;
  qcInspectorId?: string;
  qcPassedQuantity: number | null;
  qcRejectedQuantity: number | null;
  qcNotes?: string;
}

export const emptyManufacturingOrderFormData: ManufacturingOrderFormData = {
  orderNo: "",
  orderDate: new Date().toISOString().split("T")[0],
  finishedGoodId: "",
  bomId: "",
  productionWarehouseId: "",
  sourceLocationId: "",
  destinationLocationId: "",
  plannedQuantity: "1",
  producedQuantity: "0",
  status: "PLANNED",
  batchId: "",
  routingId: "",
  serialNumbers: [],
  qcStatus: "PENDING",
  qcInspectorId: "",
  qcPassedQuantity: "0",
  qcRejectedQuantity: "0",
  qcNotes: "",
};

export interface ManufacturingOrderPayload {
  orderNo: string;
  orderDate: string;
  finishedGoodId: number;
  bomId: number;
  productionWarehouseId: number;
  sourceLocationId?: number | null;
  destinationLocationId?: number | null;
  plannedQuantity: number;
  producedQuantity: number;
  status: ManufacturingOrderStatus;
  routingId?: number;
  qcStatus?: ManufacturingQcStatus;
  qcInspectorId?: number | null;
  qcPassedQuantity?: number;
  qcRejectedQuantity?: number;
  qcNotes?: string;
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
  locations: InventorySelectOption[];
  routings: InventorySelectOption[];
}

export type ManufacturingOrderListResponse = InventoryListResponse<ManufacturingOrderRecord>;
