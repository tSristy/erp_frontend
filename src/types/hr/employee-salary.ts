import type { HrListResponse } from "@/types/hr/hr";

export interface EmployeeSalaryData {
  id: string | number;
  employeeId: string | number | null;
  employee: string;
  grossSalary: string | number;
}

export interface EmployeeSalaryFormData {
  employeeId: string;
  grossSalary: string;
}

export interface EmployeeSalaryPayload {
  employeeId: number;
  grossSalary: number;
}

export interface FetchEmployeeSalaryParams {
  page?: number;
  limit?: number;
  search?: string;
}

export type EmployeeSalaryListResponse = HrListResponse<EmployeeSalaryData>;
