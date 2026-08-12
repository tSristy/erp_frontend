import type { HrListResponse } from "@/types/hr/hr";

export interface ShiftData {
  id: string | number;
  code: string;
  name: string;
  inTime: string;
  outTime: string;
  graceMinutes: string | number;
}

export interface ShiftFormData {
  code: string;
  name: string;
  inTime: string;
  outTime: string;
  graceMinutes: string;
}

export interface ShiftPayload {
  code: string;
  name: string;
  inTime: string;
  outTime: string;
  graceMinutes: number;
}

export interface FetchShiftParams {
  page?: number;
  limit?: number;
  search?: string;
}

export type ShiftListResponse = HrListResponse<ShiftData>;
