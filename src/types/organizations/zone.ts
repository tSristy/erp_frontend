import type { InventoryListResponse } from "@/types/inventory/inventory";

export interface ZoneRecord {
  id: string | number;
  code: string;
  name: string;
  regionalManagerId: string | number | null;
  regionalManagerName?: string;
  active: boolean;
}

export interface ZoneFormData {
  code: string;
  name: string;
  regionalManagerId: string;
  active: boolean;
}

export interface ZonePayload {
  code: string;
  name: string;
  regionalManagerId: number | null;
  active: boolean;
}

export type ZoneListResponse = InventoryListResponse<ZoneRecord>;
