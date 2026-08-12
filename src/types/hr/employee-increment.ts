import type { HrListResponse } from "@/types/hr/hr";

export interface EmployeeIncrementData {
  id: string | number;
  employeeId?: string | number | null;
  employee: string;
  previousSalary: string | number;
  newSalary: string | number;
  incrementDate: string;
  remarks: string;
}

export interface EmployeeIncrementFormData {
  employeeId: string;
  previousSalary: string;
  newSalary: string;
  incrementDate: string;
  remarks: string;
}

export interface EmployeeIncrementPayload {
  employeeId: number;
  previousSalary: number;
  newSalary: number;
  incrementDate: string;
  remarks?: string;
}

export interface FetchEmployeeIncrementParams {
  page?: number;
  limit?: number;
  search?: string;
}

export type EmployeeIncrementListResponse = HrListResponse<EmployeeIncrementData>;
