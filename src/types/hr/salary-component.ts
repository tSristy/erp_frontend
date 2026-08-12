import type { HrListResponse, HrSelectOption } from "@/types/hr/hr";

export interface SalaryComponentData {
  id: string | number;
  name: string;
  description: string;
  type: string;
  calculationMethod: string;
  amount: string | number;
}

export interface SalaryComponentFormData {
  name: string;
  description: string;
  type: string;
  calculationMethod: string;
  amount: string;
}

export interface SalaryComponentPayload {
  name: string;
  description: string | null;
  type: string;
  calculationMethod: string;
  amount: number;
}

export interface FetchSalaryComponentParams {
  page?: number;
  limit?: number;
  search?: string;
}

export type SalaryComponentListResponse = HrListResponse<SalaryComponentData>;
export type SalaryComponentOption = HrSelectOption;
