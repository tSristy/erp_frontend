export interface FinanceListResponse<T> {
  data: T[];
  total: number;
}

export interface FinanceSelectOption {
  value: string;
  label: string;
  meta?: string;
  disabled?: boolean;
}

export type FinanceFormMode = "create" | "edit" | "view";

export interface AccountData {
  id: number;
  code: string;
  name: string;
  accountType: string;
  parent: string;
  allowPosting: boolean;
  active: boolean;
}

export interface AccountFormData {
  code: string;
  name: string;
  accountType: string;
  parent: string;
  allowPosting: boolean;
  active: boolean;
}

export interface AccountBalanceData {
  id: number;
  account: string;
  fiscalYear: string;
  fiscalPeriod: string;
  branch: string;
  openingDebit: string | number;
  openingCredit: string | number;
  periodDebit: string | number;
  periodCredit: string | number;
  closingDebit: string | number;
  closingCredit: string | number;
}

export interface AccountBalanceFormData {
  account: string;
  fiscalYear: string;
  fiscalPeriod: string;
  branch: string;
  openingDebit: string;
  openingCredit: string;
  periodDebit: string;
  periodCredit: string;
  closingDebit: string;
  closingCredit: string;
}

export interface FiscalPeriodFormData {
  id: string;
  periodName: string;
  startDate: string;
  endDate: string;
  status: string;
}

export interface FiscalYearData {
  id: number;
  yearCode: string;
  startDate: string;
  endDate: string;
  active: boolean;
  closed: boolean;
  totalPeriods: number;
}

export interface FiscalYearFormData {
  yearCode: string;
  startDate: string;
  endDate: string;
  active: boolean;
  closed: boolean;
  periods: FiscalPeriodFormData[];
}

// export interface JournalEntryLineFormData {
//   id: string | number;
//   account: string;
//   debit: string;
//   credit: string;
//   costCenter: string;
//   profitCenter: string;
//   branch: string;
// }

// export interface JournalEntryData {
//   id: string | number;
//   journalNo: string;
//   postingDate: string;
//   referenceType: string;
//   referenceId: string | number;
//   status: string;
//   totalDebit: string | number;
//   totalCredit: string | number;
// }

// export interface JournalEntryFormData {
//   journalNo: string;
//   postingDate: string;
//   referenceType: string;
//   referenceId: string;
//   status: string;
//   totalDebit: string;
//   totalCredit: string;
//   lines: JournalEntryLineFormData[];
// }

export interface StatementSetupAccountFormData {
  id: string;
  account: string;
}

export interface StatementSetupData {
  id: number;
  serialNo: string | number;
  parentSerialNo: string | number;
  levelNo: string | number;
  reportType: string;
  particulars: string;
  calculationType: string;
  formula?: string | null;
  balanceType: string;
  visible: boolean;
  bold: boolean;
  bottomLine: boolean;
}

export interface StatementSetupFormData {
  serialNo: string;
  parentSerialNo: string;
  levelNo: string;
  reportType: string;
  particulars: string;
  calculationType: string;
  formula: string;
  bold: boolean;
  visible: boolean;
  bottomLine: boolean;
  balanceType: string;
  accounts: StatementSetupAccountFormData[];
}

export type AccountListResponse = FinanceListResponse<AccountData>;
export type AccountBalanceListResponse = FinanceListResponse<AccountBalanceData>;
export type FiscalYearListResponse = FinanceListResponse<FiscalYearData>;
// export type JournalEntryListResponse = FinanceListResponse<JournalEntryData>;
export type StatementSetupListResponse = FinanceListResponse<StatementSetupData>;
