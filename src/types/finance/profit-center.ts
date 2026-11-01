export type ProfitCenterType = 'SALES' | 'FACTORY' | 'PROJECT' | 'REGION';

export interface ProfitCenterRecord {
  id: number;
  code: string;
  name: string;
  shortName?: string;
  type?: ProfitCenterType;
  managerName?: string;
  managerEmail?: string;
  contactNo?: string;
  currencyCode?: string;
  active?: boolean;
  effectiveFrom?: string;
  effectiveTo?: string;
  remarks?: string;
  branchId?: number;
  parentId?: number;
}

export interface ProfitCenterFormData extends Omit<ProfitCenterRecord, 'id'> {
  id?: number;
}
