import type { HrListResponse } from "@/types/hr/hr";

export interface ProvidentFundData {
  id: string | number;
  employeeId: string | number | null;
  employee: string;
  employeeContribution: string | number;
  employerContribution: string | number;
  totalContribution: string | number;
}

export interface ProvidentFundFormData {
  employeeId: string;
  employeeContribution: string;
  employerContribution: string;
}

export interface ProvidentFundPayload {
  employeeId: number;
  employeeContribution: number;
  employerContribution: number;
}

export interface FetchProvidentFundParams {
  page?: number;
  limit?: number;
  search?: string;
}

export type ProvidentFundListResponse = HrListResponse<ProvidentFundData>;
