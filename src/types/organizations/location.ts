import type { InventoryListResponse } from "@/types/inventory/inventory";

export interface LocationRecord {
  id: string | number;
  code: string;
  name: string;
  type: string;
  active: boolean;
  pickable: boolean;
  receivable: boolean;
  dispatchable: boolean;
  quarantine: boolean;
  damageLocation: boolean;
  returnLocation: boolean;
  sequenceNo: string;
  maxWeight: string;
  maxVolume: string;
  currentCapacity: string;
  remarks: string;
  parent: string;
  parentId?: string | number | null;
  warehouse: string;
  warehouseId?: string | number | null;
}

export interface LocationFormData {
  code: string;
  name: string;
  type: string;
  active: boolean;
  pickable: boolean;
  receivable: boolean;
  dispatchable: boolean;
  quarantine: boolean;
  damageLocation: boolean;
  returnLocation: boolean;
  sequenceNo: string;
  maxWeight: string;
  maxVolume: string;
  currentCapacity: string;
  remarks: string;
  parent: string;
  warehouse: string;
}

export interface LocationEntityReference {
  id: number;
}

export interface LocationPayload {
  code: string;
  name: string;
  type?: string;
  active: boolean;
  pickable: boolean;
  receivable: boolean;
  dispatchable: boolean;
  quarantine: boolean;
  damageLocation: boolean;
  returnLocation: boolean;
  sequenceNo?: number;
  maxWeight?: number;
  maxVolume?: number;
  currentCapacity?: number;
  remarks?: string;
  parent?: LocationEntityReference;
  warehouse?: LocationEntityReference;
}

export type LocationListResponse = InventoryListResponse<LocationRecord>;
