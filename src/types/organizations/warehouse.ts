import type { InventoryListResponse } from "@/types/inventory/inventory";

export interface WarehouseRecord {
  id: string | number;
  code: string;
  name: string;
  shortName: string;
  type: string;
  warehouseCategory: string;
  displayOrder: string;
  active: boolean;
  defaultWarehouse: boolean;
  allowNegativeStock: boolean;
  batchManaged: boolean;
  serialManaged: boolean;
  binManaged: boolean;
  quarantineEnabled: boolean;
  contactPerson: string;
  email: string;
  phone: string;
  country: string;
  city: string;
  zipCode: string;
  address: string;
  latitude: string;
  longitude: string;
  effectiveFrom: string;
  effectiveTo: string;
  remarks: string;
  branch: string;
  branchId?: string | number | null;
  inventoryAccount: string;
  cogsAccount: string;
  salesRevenueAccount: string;
  salesReturnAccount: string;
  wipAccount: string;
}

export interface WarehouseFormData {
  code: string;
  name: string;
  shortName: string;
  type: string;
  warehouseCategory: string;
  displayOrder: string;
  active: boolean;
  defaultWarehouse: boolean;
  allowNegativeStock: boolean;
  batchManaged: boolean;
  serialManaged: boolean;
  binManaged: boolean;
  quarantineEnabled: boolean;
  contactPerson: string;
  email: string;
  phone: string;
  country: string;
  city: string;
  zipCode: string;
  address: string;
  latitude: string;
  longitude: string;
  effectiveFrom: string;
  effectiveTo: string;
  remarks: string;
  branch: string;
  inventoryAccount: string;
  cogsAccount: string;
  salesRevenueAccount: string;
  salesReturnAccount: string;
  wipAccount: string;
}

export interface WarehousePayload {
  code: string;
  name: string;
  shortName?: string;
  type?: string;
  warehouseCategory?: string;
  displayOrder?: number;
  active: boolean;
  defaultWarehouse: boolean;
  allowNegativeStock: boolean;
  batchManaged: boolean;
  serialManaged: boolean;
  binManaged: boolean;
  quarantineEnabled: boolean;
  contactPerson?: string;
  email?: string;
  phone?: string;
  country?: string;
  city?: string;
  zipCode?: string;
  address?: string;
  latitude?: number;
  longitude?: number;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  remarks?: string;
  branch?: { id: number } | string;
  inventoryAccount?: string;
  cogsAccount?: string;
  salesRevenueAccount?: string;
  salesReturnAccount?: string;
  wipAccount?: string;
}

export type WarehouseListResponse = InventoryListResponse<WarehouseRecord>;
