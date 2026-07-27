export interface VendorDetailRecord {
  id: string;
  partner: string;
  partnerId?: string;
  leadTimeDays: number;
  supplierType: string;
  preferredVendor: boolean;
}

export interface VendorDetailFormData {
  partner: string;
  leadTimeDays: string;
  supplierType: string;
  preferredVendor: boolean;
}

export interface VendorDetailPayload {
  partner?: { id: number };
  leadTimeDays?: number;
  supplierType?: string;
  preferredVendor?: boolean;
}
