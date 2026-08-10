import type { InventoryListResponse } from "@/types/inventory/inventory";

export interface AreaRecord {
  id: string | number;
  code: string;
  name: string;
  areaManagerId: string | number | null;
  areaManagerName?: string;
  zoneId: string | number | null;
  zoneName?: string;
  active: boolean;
}

export interface AreaFormData {
  code: string;
  name: string;
  areaManagerId: string;
  zoneId: string;
  active: boolean;
}

export interface AreaPayload {
  code: string;
  name: string;
  areaManagerId: number | null;
  zoneId: number | null;
  active: boolean;
}

export type AreaListResponse = InventoryListResponse<AreaRecord>;
