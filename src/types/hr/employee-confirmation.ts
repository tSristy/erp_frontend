import type { HrListResponse } from "@/types/hr/hr";

export interface EmployeeConfirmationData {
  id: string | number;
  employeeId?: string | number | null;
  employee: string;
  confirmationDate: string;
  status: string;
  remarks: string;
}

export interface EmployeeConfirmationFormData {
  employeeId: string;
  confirmationDate: string;
  status: string;
  remarks: string;
}

export interface EmployeeConfirmationPayload {
  employeeId: number;
  confirmationDate: string;
  status: string;
  remarks?: string;
}

export interface FetchEmployeeConfirmationParams {
  page?: number;
  limit?: number;
  search?: string;
}

export type EmployeeConfirmationListResponse = HrListResponse<EmployeeConfirmationData>;
