import type { InventoryListResponse } from "@/types/inventory/inventory";

export interface BranchRecord {
  id: string | number;
  code: string;
  name: string;
  shortName: string;
  branchType: string;
  email: string;
  phone: string;
  country: string;
  city: string;
  zipCode: string;
  address: string;
  active: boolean;
  headOffice: boolean;
  company: string;
  companyId?: string | number | null;
}

export interface BranchFormData {
  code: string;
  name: string;
  shortName: string;
  branchType: string;
  email: string;
  phone: string;
  country: string;
  city: string;
  zipCode: string;
  address: string;
  active: boolean;
  headOffice: boolean;
  company: string;
}

export interface BranchPayload {
  code: string;
  name: string;
  shortName?: string;
  branchType?: string;
  email?: string;
  phone?: string;
  country?: string;
  city?: string;
  zipCode?: string;
  address?: string;
  active: boolean;
  headOffice: boolean;
  companyId?: number;
}

export type BranchListResponse = InventoryListResponse<BranchRecord>;
