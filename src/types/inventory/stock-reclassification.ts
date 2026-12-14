export interface StockReclassificationRecord {
  id: number;
  reclassNo: string;
  reclassDate: string;
  warehouse: string;
  warehouseId?: string;
  status: string;
}

export interface StockReclassificationPayloadDetail {
  sourceProduct?: { id: number };
  destinationProduct?: { id: number };
  sourceLocation?: { id: number };
  destinationLocation?: { id: number };
  sourceQuantity?: number;
  destinationQuantity?: number;
  unitCost?: number;
  lineTotal?: number;
}

export interface StockReclassificationPayload {
  reclassNo?: string;
  reclassDate?: string;
  warehouse?: { id: number };
  status?: string;
  details?: StockReclassificationPayloadDetail[];
}
