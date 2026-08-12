import type { HrListResponse } from "@/types/hr/hr";

export interface LoanInstallmentData {
  id: string | number;
  loanId: string | number | null;
  loan: string;
  dueDate: string;
  amount: string | number;
}

export interface LoanInstallmentFormData {
  loanId: string;
  dueDate: string;
  amount: string;
}

export interface LoanInstallmentPayload {
  loanId: number;
  dueDate: string;
  amount: number;
}

export interface FetchLoanInstallmentParams {
  page?: number;
  limit?: number;
  search?: string;
}

export type LoanInstallmentListResponse =
  HrListResponse<LoanInstallmentData>;
