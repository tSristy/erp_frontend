import type { HrListResponse } from "@/types/hr/hr";

export interface BiometricDeviceData {
  id: string | number;
  deviceCode: string;
  deviceName: string;
  ipAddress: string;
  port: string | number;
}

export interface BiometricDeviceFormData {
  deviceCode: string;
  deviceName: string;
  ipAddress: string;
  port: string;
}

export interface BiometricDevicePayload {
  deviceCode: string;
  deviceName: string;
  ipAddress?: string;
  port?: number;
}

export interface FetchBiometricDeviceParams {
  page?: number;
  limit?: number;
  search?: string;
}

export type BiometricDeviceListResponse = HrListResponse<BiometricDeviceData>;
