export type AccountType = 'ASSET' | 'LIABILITY' | 'EQUITY' | 'INCOME' | 'EXPENSE';

export interface AccountRecord {
  id: number;
  code: string;
  name: string;
  accountType?: AccountType;
  parentId?: number;
  allowPosting?: boolean;
  active?: boolean;
  businessPartnerRequired?: boolean;
  costCenterRequired?: boolean;
  projectRequired?: boolean;
  internalOrderRequired?: boolean;
  lcRequired?: boolean;
  loanRequired?: boolean;
}

export interface AccountFormData extends Omit<AccountRecord, 'id'> {
  id?: number;
}
