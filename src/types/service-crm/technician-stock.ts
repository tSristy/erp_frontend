export type TechnicianMovementType = "KIT_ISSUE" | "KIT_RETURN";

export interface TechnicianStockMovementLine {
  id?: string | number;
  productId: string | number;
  productName?: string;
  variantId?: string | number | null;
  variantLabel?: string;
  quantity: number;
  unitCost?: number;
}

export interface TechnicianStockMovementRecord {
  id: string;
  movementNo: string;
  movementDate: string;
  movementType: TechnicianMovementType;
  technicianId: string | number;
  technicianName?: string;
  mainWarehouseId: string | number;
  mainWarehouseName?: string;
  fieldWarehouseId: string | number;
  fieldWarehouseName?: string;
  stockTransferId?: string | number | null;
  stockTransferNo?: string;
  status: "COMPLETED" | "DRAFT";
  remarks?: string;
  lines: TechnicianStockMovementLine[];
}

export interface TechnicianStockMovementFormData {
  movementDate: string;
  movementType: TechnicianMovementType;
  technicianId: string;
  mainWarehouseId: string;
  fieldWarehouseId: string;
  mainLocationId?: string;
  fieldLocationId?: string;
  remarks: string;
  lines: {
    id: string | number;
    productId: string;
    variantId: string;
    quantity: string;
    unitCost: string;
  }[];
}

export interface TechnicianStockBalanceItem {
  id: string;
  key: string;
  technicianId: string;
  technicianName: string;
  fieldWarehouseId: string;
  fieldWarehouseName: string;
  productId: string;
  productName: string;
  variantId: string;
  variantLabel: string;
  quantityIssuedToTech: number;
  quantityReturnedToStore: number;
  quantityConsumedOnJobs: number;
  inHandQuantity: number;
}
