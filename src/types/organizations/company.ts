import type { InventoryListResponse } from "@/types/inventory/inventory";

export interface CompanyRecord {
  id: string | number;
  code: string;
  name: string;
  shortName: string;
  email: string;
  phone: string;
  mobile: string;
  website: string;
  country: string;
  division: string;
  district: string;
  city: string;
  zipCode: string;
  address: string;
  taxNumber: string;
  vatNumber: string;
  tradeLicenseNo: string;
  currencyCode: string;
  timezone: string;
  languageCode: string;
  logoUrl: string;
  active: boolean;
  startDate: string;
  endDate: string;
}

export type CompanyFormData = Omit<CompanyRecord, "id">;

export interface CompanyPayload {
  code: string;
  name: string;
  shortName?: string;
  email?: string;
  phone?: string;
  mobile?: string;
  website?: string;
  country?: string;
  division?: string;
  district?: string;
  city?: string;
  zipCode?: string;
  address?: string;
  taxNumber?: string;
  vatNumber?: string;
  tradeLicenseNo?: string;
  currencyCode?: string;
  timezone?: string;
  languageCode?: string;
  logoUrl?: string;
  active: boolean;
  startDate?: string | null;
  endDate?: string | null;
}

export type CompanyListResponse = InventoryListResponse<CompanyRecord>;
