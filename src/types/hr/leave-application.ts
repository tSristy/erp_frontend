import type { HrListResponse } from "@/types/hr/hr";

export interface LeaveApplicationData {
  id: string | number;
  employeeId: string | number | null;
  employee: string;
  leaveTypeId: string | number | null;
  leaveType: string;
  fromDate: string;
  toDate: string;
  days: string | number;
  reason: string;
  status: string;
}

export interface LeaveApplicationFormData {
  employeeId: string;
  leaveTypeId: string;
  fromDate: string;
  toDate: string;
  days: string;
  reason: string;
  status: string;
}

export interface LeaveApplicationPayload {
  employeeId: number;
  leaveTypeId: number;
  fromDate: string;
  toDate: string;
  days: number;
  reason: string | null;
  status: string;
}

export interface FetchLeaveApplicationParams {
  page?: number;
  limit?: number;
  search?: string;
}

export type LeaveApplicationListResponse = HrListResponse<LeaveApplicationData>;
