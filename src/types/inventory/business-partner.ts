import type { InventoryListResponse } from "./inventory";

export type BusinessPartnerRole = "CUSTOMER" | "VENDOR" | "BOTH" | string;
export type BusinessPartnerType = "COMPANY" | "INDIVIDUAL" | string;

export interface BusinessPartnerRecord {
  id: string | number;
  code: string;
  name: string;
  partnerType: BusinessPartnerType;
  role?: BusinessPartnerRole;
  email?: string;
  phone?: string;
  mobile?: string;
  website?: string;
  active: boolean;
  remarks?: string;
  addressType?: string;
  country?: string;
  city?: string;
  zipCode?: string;
  addressLine?: string;
  isDefault?: boolean;
  creditLimit?: string | number;
  paymentTermDays?: string | number;
  currency?: string;
  taxNumber?: string;
  vatNumber?: string;
  bankAccount?: string;
  grnClearingAccount?: string;
  accountsReceivableAccount?: string;
}

export interface BusinessPartnerFormData {
  code: string;
  name: string;
  partnerType: string;
  role: string;
  email: string;
  phone: string;
  mobile: string;
  website: string;
  active: boolean;
  remarks: string;
  addressType: string;
  country: string;
  city: string;
  zipCode: string;
  addressLine: string;
  isDefault: boolean;
  creditLimit: string;
  paymentTermDays: string;
  currency: string;
  taxNumber: string;
  vatNumber: string;
  bankAccount: string;
  grnClearingAccount: string;
  accountsReceivableAccount: string;
}

export interface BusinessPartnerPayload {
  code: string;
  name: string;
  partnerType: string;
  role: string;
  email: string | null;
  phone: string | null;
  mobile: string | null;
  website: string | null;
  active: boolean;
  remarks: string | null;
  addressType: string | null;
  country: string | null;
  city: string | null;
  zipCode: string | null;
  addressLine: string | null;
  isDefault: boolean;
  creditLimit: number | null;
  paymentTermDays: number | null;
  currency: string | null;
  taxNumber: string | null;
  vatNumber: string | null;
  bankAccount: string | null;
  grnClearingAccount: string | null;
  accountsReceivableAccount: string | null;
}

export type BusinessPartnerListResponse = InventoryListResponse<BusinessPartnerRecord>;
