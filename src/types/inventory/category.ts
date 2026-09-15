import type { InventoryListResponse } from "./inventory";

export interface CategoryRecord {
  id: string | number;
  name: string;
  code: string;
  parent?: string;
  parentId?: string | number | null;
  active?: boolean;
}

export interface CategoryFormData {
  name: string;
  code: string;
  parent: string;
}

export interface CategoryPayload {
  name: string;
  code: string;
  parent: { id: number } | null;
}

export type CategoryListResponse = InventoryListResponse<CategoryRecord>;
