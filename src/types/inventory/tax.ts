import type { InventoryListResponse } from "./inventory";

export type TaxType = "VAT" | "VDS" | "TDS" | "TCS";

export interface TaxRecord {
  id: string | number;
  code?: string;
  name: string;
  taxType?: TaxType | string;
  rate: string | number;
  validFrom?: string;
  validTo?: string;
  sroReference?: string;
  description?: string;
  active?: boolean;
}

export interface TaxFormData {
  code: string;
  name: string;
  taxType: TaxType | string;
  rate: string;
  validFrom: string;
  validTo: string;
  sroReference: string;
  description: string;
  active: boolean;
}

export interface TaxPayload {
  code?: string;
  name: string;
  taxType?: string;
  rate: number;
  validFrom?: string | null;
  validTo?: string | null;
  sroReference?: string | null;
  description?: string | null;
  active?: boolean;
}

export type TaxListResponse = InventoryListResponse<TaxRecord>;
