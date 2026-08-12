import type { HrListResponse } from "@/types/hr/hr";

export interface PayslipComponentData {
  id: string | number;
  payslipId: string | number | null;
  payslip: string;
  salaryComponentId: string | number | null;
  salaryComponent: string;
  type: string;
  amount: string | number;
}

export interface PayslipComponentFormData {
  payslipId: string;
  salaryComponentId: string;
  type: string;
  amount: string;
}

export interface PayslipComponentPayload {
  payslipId: number;
  salaryComponentId: number;
  type: string;
  amount: number;
}

export interface FetchPayslipComponentParams {
  page?: number;
  limit?: number;
  search?: string;
}

export type PayslipComponentListResponse = HrListResponse<PayslipComponentData>;
