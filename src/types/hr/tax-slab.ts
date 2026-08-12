import type { HrListResponse } from "@/types/hr/hr";

export interface TaxSlabData {
  id: string | number;
  fromAmount: string | number;
  toAmount: string | number;
  percentage: string | number;
}

export interface TaxSlabFormData {
  fromAmount: string;
  toAmount: string;
  percentage: string;
}

export interface TaxSlabPayload {
  fromAmount: number;
  toAmount: number;
  percentage: number;
}

export interface FetchTaxSlabParams {
  page?: number;
  limit?: number;
  search?: string;
}

export type TaxSlabListResponse = HrListResponse<TaxSlabData>;
