import type { HrListResponse, HrSelectOption } from "@/types/hr/hr";

export interface PayslipData {
  id: string | number;
  employeeId: string | number | null;
  employee: string;
  payrollProcessId: string | number | null;
  payrollProcess: string;
  processMonth: string | number;
  processYear: string | number;
  grossSalary: string | number;
  totalEarning: string | number;
  totalDeduction: string | number;
  netPayable: string | number;
  status: string;
}

export interface PayslipComponentInline {
  id: string | number;
  salaryComponentId: string | number;
  salaryComponentName: string;
  type: string;
  amount: string | number;
}

export interface PayslipFormData {
  employeeId: string;
  payrollProcessId: string;
  processMonth: string;
  processYear: string;
  grossSalary: string;
  totalEarning: string;
  totalDeduction: string;
  netPayable: string;
  status: string;
  components?: PayslipComponentInline[];
}

export interface PayslipPayload {
  employeeId: number;
  payrollProcessId: number;
  processMonth: number;
  processYear: number;
  grossSalary: number;
  totalEarning: number;
  totalDeduction: number;
  netPayable: number;
  status: string;
}

export interface FetchPayslipParams {
  page?: number;
  limit?: number;
  search?: string;
}

export type PayslipListResponse = HrListResponse<PayslipData>;
export type PayslipOption = HrSelectOption;
