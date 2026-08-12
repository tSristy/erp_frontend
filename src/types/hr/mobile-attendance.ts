import type { HrListResponse } from "@/types/hr/hr";

export interface MobileAttendanceData {
  id: string | number;
  employeeId?: string | number | null;
  employee: string;
  attendanceTime: string;
  latitude: string | number;
  longitude: string | number;
  attendanceType: string;
}

export interface MobileAttendanceFormData {
  employeeId: string;
  attendanceTime: string;
  latitude: string;
  longitude: string;
  attendanceType: string;
}

export interface MobileAttendancePayload {
  employeeId: number;
  attendanceTime: string;
  latitude: number;
  longitude: number;
  attendanceType: string;
}

export interface FetchMobileAttendanceParams {
  page?: number;
  limit?: number;
  search?: string;
}

export type MobileAttendanceListResponse = HrListResponse<MobileAttendanceData>;
