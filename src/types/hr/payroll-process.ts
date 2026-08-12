import type { HrListResponse, HrSelectOption } from "@/types/hr/hr";

export interface PayrollProcessData {
  id: string | number;
  processDate: string;
  processMonth: string | number;
  processYear: string | number;
  status: string;
  totalEarning: string | number;
  totalDeduction: string | number;
  netPayment: string | number;
}

export interface PayrollProcessFormData {
  processDate: string;
  processMonth: string;
  processYear: string;
  status: string;
  totalEarning: string;
  totalDeduction: string;
  netPayment: string;
}

export interface PayrollProcessPayload {
  processDate: string;
  processMonth: number;
  processYear: number;
  status: string;
  totalEarning: number;
  totalDeduction: number;
  netPayment: number;
}

export interface FetchPayrollProcessParams {
  page?: number;
  limit?: number;
  search?: string;
}

export type PayrollProcessListResponse = HrListResponse<PayrollProcessData>;
export type PayrollProcessOption = HrSelectOption;
