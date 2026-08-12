import type { HrListResponse } from "@/types/hr/hr";

export interface EmployeeTransferData {
  id: string | number;
  employeeId?: string | number | null;
  employee: string;
  previousBranchId?: string | number | null;
  previousBranch: string;
  newBranchId?: string | number | null;
  newBranch: string;
  previousDepartmentId?: string | number | null;
  previousDepartment: string;
  newDepartmentId?: string | number | null;
  newDepartment: string;
  transferDate: string;
  remarks: string;
}

export interface EmployeeTransferFormData {
  employeeId: string;
  previousBranchId: string;
  newBranchId: string;
  previousDepartmentId: string;
  newDepartmentId: string;
  transferDate: string;
  remarks: string;
}

export interface EmployeeTransferPayload {
  employeeId: number;
  previousBranchId: number;
  newBranchId: number;
  previousDepartmentId: number;
  newDepartmentId: number;
  transferDate: string;
  remarks: string | null;
}

export interface FetchEmployeeTransferParams {
  page?: number;
  limit?: number;
  search?: string;
}

export type EmployeeTransferListResponse = HrListResponse<EmployeeTransferData>;
