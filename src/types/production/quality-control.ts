import type { InventoryListResponse, InventorySelectOption } from "@/types/inventory/inventory";
import type { ManufacturingQcStatus } from "@/types/production/manufacturing-order";

export interface QualityInspectionFormData {
  id?: string | number;
  inspectionNo: string;
  inspectionDate: string;
  manufacturingOrderId: string;
  manufacturingOrderNo?: string;
  finishedGoodId?: string;
  finishedGoodName?: string;
  plannedQuantity?: string;
  inspectorId: string;
  inspectedQuantity: string;
  passedQuantity: string;
  rejectedQuantity: string;
  reworkQuantity: string;
  status: ManufacturingQcStatus;
  defectReason: string;
  remarks: string;
}

export interface QualityInspectionRecord {
  id: string | number;
  inspectionNo: string;
  inspectionDate: string;
  manufacturingOrderId: string;
  manufacturingOrderNo: string;
  finishedGoodId: string;
  finishedGoodName: string;
  plannedQuantity: number | null;
  inspectorId: string;
  inspectedQuantity: number;
  passedQuantity: number;
  rejectedQuantity: number;
  reworkQuantity: number;
  status: ManufacturingQcStatus;
  defectReason: string;
  remarks: string;
}

export interface QualityInspectionPayload {
  inspectionNo?: string;
  inspectionDate: string;
  manufacturingOrderId: number;
  inspectorId: number | null;
  inspectedQuantity: number;
  passedQuantity: number;
  rejectedQuantity: number;
  reworkQuantity: number;
  status: ManufacturingQcStatus;
  defectReason: string;
  remarks: string;
}

export interface QualityInspectionDependencies {
  manufacturingOrders: (InventorySelectOption & {
    orderNo: string;
    finishedGoodName: string;
    plannedQuantity: number;
    producedQuantity: number;
    qcStatus: ManufacturingQcStatus;
  })[];
  inspectors: InventorySelectOption[];
}

export type QualityInspectionListResponse = InventoryListResponse<QualityInspectionRecord>;
