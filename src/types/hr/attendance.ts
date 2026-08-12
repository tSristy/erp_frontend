import type { HrListResponse } from "@/types/hr/hr";

export interface AttendanceData {
  id: string | number;
  employee: string;
  employeeId?: string | number | null;
  attendanceDate: string;
  inTime: string;
  outTime: string;
  shift: string;
  shiftId?: string | number | null;
  late: boolean;
  earlyOut: boolean;
  absent: boolean;
  workedHours: string | number;
  overtimeHours: string | number;
}

export interface AttendanceFormData {
  employeeId: string;
  attendanceDate: string;
  inTime: string;
  outTime: string;
  shiftId: string;
  late: boolean;
  earlyOut: boolean;
  absent: boolean;
  workedHours: string;
  overtimeHours: string;
}

export interface AttendancePayload {
  employeeId: number;
  attendanceDate: string;
  inTime?: string;
  outTime?: string;
  shiftId?: number;
  late: boolean;
  earlyOut: boolean;
  absent: boolean;
  workedHours?: number;
  overtimeHours?: number;
}

export interface FetchAttendanceParams {
  page?: number;
  limit?: number;
  search?: string;
}

export type AttendanceListResponse = HrListResponse<AttendanceData>;
