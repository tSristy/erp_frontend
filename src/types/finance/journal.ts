import type { FinanceListResponse } from "./finance";

export interface JournalEntryLineFormData {
  id: string | number;
  account: string;
  debit: string;
  credit: string;
  costCenter: string;
  profitCenter: string;
  branch: string;
  businessPartner: string;
  project: string;
  internalOrder: string;
  letterOfCredit: string;
  loan: string;
}

export interface JournalEntryData {
  id: string | number;
  journalNo: string;
  postingDate: string;
  referenceType: string;
  referenceId: string | number;
  status: string;
  totalDebit: string | number;
  totalCredit: string | number;
}

export interface JournalEntryFormData {
  journalNo: string;
  postingDate: string;
  referenceType: string;
  referenceId: string;
  status: string;
  totalDebit: string;
  totalCredit: string;
  lines: JournalEntryLineFormData[];
}

export interface JournalEntryPayloadLine {
  id?: number | null;
  account: { id: number } | null;
  debit: number;
  credit: number;
  costCenter: { id: number } | null;
  profitCenter: { id: number } | null;
  branch: { id: number } | null;
  businessPartner: { id: number } | null;
  project: { id: number } | null;
  internalOrder: { id: number } | null;
  letterOfCredit: { id: number } | null;
  loan: { id: number } | null;
}

export interface JournalEntryPayload {
  journalNo: string;
  postingDate: string;
  referenceType: string;
  referenceId: number | null;
  status: string;
  totalDebit: number;
  totalCredit: number;
  lines: JournalEntryPayloadLine[];
}

export type JournalEntryListResponse = FinanceListResponse<JournalEntryData>;