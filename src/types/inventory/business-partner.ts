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
  isWithholdingEntity?: boolean;
  hasProofOfSubmissionReturn?: boolean;
  bankAccount?: string;
  grnClearingAccount?: string;
  accountsReceivableAccount?: string;
  accountsPayableAccount?: string;
  equityPercentage?: string | number;
  equityAccount?: string;
  dividendPayableAccount?: string;
  customerDetail?: any;
  vendorDetail?: any;
  shareholderDetail?: any;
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
  isWithholdingEntity: boolean;
  hasProofOfSubmissionReturn: boolean;
  bankAccount: string;
  grnClearingAccount: string;
  accountsReceivableAccount: string;
  accountsPayableAccount: string;
  equityPercentage: string;
  equityAccount: string;
  dividendPayableAccount: string;
  // Vendor Fields
  leadTimeDays: string;
  supplierType: string;
  preferredVendor: boolean;
  vendorPaymentTermDays: string;
  
  // Customer Fields
  customerGroup: string;
  priceList: string;
  allowPartialDelivery: boolean;
  territory: string;
  customerPaymentTermDays: string;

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
  taxNumber?: string | null;
  vatNumber?: string | null;
  isWithholdingEntity?: boolean;
  hasProofOfSubmissionReturn?: boolean;
  bankAccount?: string | null;
  
  customerDetail?: {

    customerGroup: string | null;
    priceList: string | null;
    allowPartialDelivery: boolean;
    territory: { id: number } | null;
    creditLimit: number | null;
    paymentTermDays: number | null;

    accountsReceivableAccount: { id: number } | null;
  } | null;
  
  vendorDetail?: {

    leadTimeDays: number | null;
    supplierType: string | null;
    preferredVendor: boolean;
    paymentTermDays: number | null;

    accountsPayableAccount: { id: number } | null;
    grnClearingAccount: { id: number } | null;
  } | null;

  shareholderDetail?: {
    equityPercentage: number | null;
    equityAccount: { id: number } | null;
    dividendPayableAccount: { id: number } | null;
  } | null;
}

export type BusinessPartnerListResponse = InventoryListResponse<BusinessPartnerRecord>;
