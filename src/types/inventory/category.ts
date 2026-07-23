import type { InventoryListResponse } from "./inventory";

export interface CategoryRecord {
  id: string | number;
  name: string;
  parent?: string;
  parentId?: string | number | null;
  active?: boolean;
}

export interface CategoryFormData {
  name: string;
  parent: string;
}

export interface CategoryPayload {
  name: string;
  parent: { id: number } | null;
}

export type CategoryListResponse = InventoryListResponse<CategoryRecord>;
