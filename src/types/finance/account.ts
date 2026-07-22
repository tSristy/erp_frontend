export type AccountType = 'ASSET' | 'LIABILITY' | 'EQUITY' | 'INCOME' | 'EXPENSE';

export interface AccountRecord {
  id?: number;
  code: string;
  name: string;
  accountType?: AccountType;
  parentId?: number;
  allowPosting?: boolean;
  active?: boolean;
}
