export type CostCenterType = 'DIRECT' | 'INDIRECT' | 'ADMIN' | 'SHARED' | 'PRODUCTION';

export interface CostCenterRecord {
  id: number;
  code: string;
  name: string;
  shortName?: string;
  type?: CostCenterType;
  category?: string;
  allocationMethod?: string;
  budgetControlled?: boolean;
  monthlyBudget?: number;
  yearlyBudget?: number;
  active?: boolean;
  effectiveFrom?: string;
  effectiveTo?: string;
  remarks?: string;
  branchId?: number;
  profitCenterId?: number;
  parentId?: number;
}

export interface CostCenterFormData extends Omit<CostCenterRecord, 'id'> {
  id?: number;
}
