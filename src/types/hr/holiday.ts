import type { HrListResponse } from "@/types/hr/hr";

export interface HolidayData {
  id: string | number;
  code: string;
  name: string;
  fromDate: string;
  toDate: string;
  type: string;
}

export interface HolidayFormData {
  code: string;
  name: string;
  fromDate: string;
  toDate: string;
  type: string;
}

export interface HolidayPayload {
  code: string;
  name: string;
  fromDate: string;
  toDate: string;
  type: string;
}

export interface FetchHolidayParams {
  page?: number;
  limit?: number;
  search?: string;
}

export type HolidayListResponse = HrListResponse<HolidayData>;
