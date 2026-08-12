import type { HrListResponse } from "@/types/hr/hr";

export interface LeaveBalanceData {
  id: string | number;
  employeeId: string | number | null;
  employee: string;
  leaveTypeId: string | number | null;
  leaveType: string;
  totalDays: string | number;
  usedDays: string | number;
  remainingDays: string | number;
  balanceDate: string;
}

export interface LeaveBalanceFormData {
  employeeId: string;
  leaveTypeId: string;
  totalDays: string;
  usedDays: string;
  remainingDays: string;
  balanceDate: string;
}

export interface LeaveBalancePayload {
  employeeId: number;
  leaveTypeId: number;
  totalDays: number;
  usedDays: number;
  remainingDays: number;
  balanceDate: string;
}

export interface FetchLeaveBalanceParams {
  page?: number;
  limit?: number;
  search?: string;
}

export type LeaveBalanceListResponse = HrListResponse<LeaveBalanceData>;
