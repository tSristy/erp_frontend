import type { HrListResponse } from "@/types/hr/hr";

export interface EmployeeRosterData {
  id: string | number;
  employeeId?: string | number | null;
  employee: string;
  dutyDate: string;
  shiftId?: string | number | null;
  shift: string;
  holiday: boolean;
  weeklyOff: boolean;
}

export interface EmployeeRosterFormData {
  employeeId: string;
  dutyDate: string;
  shiftId: string;
  holiday: boolean;
  weeklyOff: boolean;
}

export interface EmployeeRosterPayload {
  employeeId: number;
  dutyDate: string;
  shiftId: number;
  holiday: boolean;
  weeklyOff: boolean;
}

export interface FetchEmployeeRosterParams {
  page?: number;
  limit?: number;
  search?: string;
}

export type EmployeeRosterListResponse = HrListResponse<EmployeeRosterData>;
