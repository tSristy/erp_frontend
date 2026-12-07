import type { InventoryListResponse } from "@/types/inventory/inventory";
import type { CostAccountingTreatment, CostCalculationBasis } from "@/utils/purchase-costs";

export interface CostHeadRecord {
  id: string | number;
  code: string;
  name: string;
  type: string;
  defaultTreatment?: CostAccountingTreatment;
  defaultCalculationBasis?: CostCalculationBasis;
  defaultIncludedInInventoryCost?: boolean;
  defaultPayableToVendor?: boolean;
  accountId?: string;
  accountName?: string;
}

export interface CostHeadFormData {
  code: string;
  name: string;
  type: string;
  defaultTreatment: CostAccountingTreatment;
  defaultCalculationBasis: CostCalculationBasis;
  defaultIncludedInInventoryCost: boolean;
  defaultPayableToVendor: boolean;
  accountId: string;
}

export interface CostHeadPayload {
  code?: string;
  name?: string;
  type?: string;
  defaultTreatment?: CostAccountingTreatment;
  defaultCalculationBasis?: CostCalculationBasis;
  defaultIncludedInInventoryCost?: boolean;
  defaultPayableToVendor?: boolean;
  account?: { id: number } | null;
}

export type CostHeadListResponse = InventoryListResponse<CostHeadRecord>;
