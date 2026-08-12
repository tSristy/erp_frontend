import type { HrListResponse } from "@/types/hr/hr";

export interface LeaveTypeData {
  id: string | number;
  name: string;
  description: string;
  days: string | number;
  type: string;
}

export interface LeaveTypeFormData {
  name: string;
  description: string;
  days: string;
  type: string;
}

export interface LeaveTypePayload {
  name: string;
  description: string | null;
  days: number;
  type: string;
}

export interface FetchLeaveTypeParams {
  page?: number;
  limit?: number;
  search?: string;
}

export type LeaveTypeListResponse = HrListResponse<LeaveTypeData>;
