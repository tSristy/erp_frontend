import type { HrListResponse, HrSelectOption } from "@/types/hr/hr";

export interface EmployeeLoanData {
  id: string | number;
  employeeId: string | number | null;
  employee: string;
  amount: string | number;
  installment: string | number;
  months: string | number;
  paidMonths: string | number;
  status: string;
}

export interface LoanInstallmentInline {
  id: string | number;
  dueDate: string;
  amount: string | number;
  status: string;
}

export interface EmployeeLoanFormData {
  employeeId: string;
  amount: string;
  installment: string;
  months: string;
  paidMonths: string;
  status: string;
  installments?: LoanInstallmentInline[];
}

export interface EmployeeLoanPayload {
  employeeId: number;
  amount: number;
  installment: number;
  months: number;
  paidMonths: number;
  status: string;
}

export interface FetchEmployeeLoanParams {
  page?: number;
  limit?: number;
  search?: string;
}

export type EmployeeLoanListResponse = HrListResponse<EmployeeLoanData>;

export type EmployeeLoanOption = HrSelectOption;
