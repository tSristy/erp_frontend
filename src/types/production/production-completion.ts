import type { ManufacturingOrderRecord } from "@/types/production/manufacturing-order";

export type ProductionCompletionOrder = ManufacturingOrderRecord;

export interface ProductionCompletionRequest {
  manufacturingOrderId: string | number;
  producedQty: number;
}

export interface ProductionCompletionResult {
  message: string;
  order: ManufacturingOrderRecord | null;
  raw: unknown;
}

export interface ProductionCompletionListResponse {
  data: ProductionCompletionOrder[];
  total: number;
}
