export interface StockTransferRecord {
  id: number;
  transferNo: string;
  transferDate: string;
  sourceWarehouse: string;
  sourceWarehouseId?: string;
  destinationWarehouse: string;
  destinationWarehouseId?: string;
  status: string;
}

export interface StockTransferPayloadDetail {
  product?: { id: number };
  sourceLocation?: string;
  destinationLocation?: string;
  quantity?: number;
  unitCost?: number;
  lineTotal?: number;
}

export interface StockTransferPayload {
  transferNo?: string;
  transferDate?: string;
  sourceWarehouse?: { id: number };
  destinationWarehouse?: { id: number };
  status?: string;
  details?: StockTransferPayloadDetail[];
}
