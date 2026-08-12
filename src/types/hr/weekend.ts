import type { HrListResponse } from "@/types/hr/hr";

export interface WeekendData {
  id: string | number;
  code: string;
  name: string;
  weekend1: string;
  weekend2: string;
}

export interface WeekendFormData {
  code: string;
  name: string;
  weekend1: string;
  weekend2: string;
}

export interface WeekendPayload {
  code: string;
  name: string;
  weekend1: string;
  weekend2: string | null;
}

export interface FetchWeekendParams {
  page?: number;
  limit?: number;
  search?: string;
}

export type WeekendListResponse = HrListResponse<WeekendData>;
