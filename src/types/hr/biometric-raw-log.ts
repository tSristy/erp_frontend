import type { HrListResponse } from "@/types/hr/hr";

export interface BiometricRawLogData {
  id: string | number;
  deviceId?: string | number | null;
  device: string;
  employeeId?: string | number | null;
  employee: string;
  deviceUserId: string;
  logTime: string;
  punchType: string;
  verifyMode: string;
  processed: boolean | null;
  rawData: string;
}

export interface FetchBiometricRawLogParams {
  page?: number;
  limit?: number;
  search?: string;
}

export type BiometricRawLogListResponse = HrListResponse<BiometricRawLogData>;
