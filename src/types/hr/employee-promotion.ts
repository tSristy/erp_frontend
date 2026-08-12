import type { HrListResponse } from "@/types/hr/hr";

export interface EmployeePromotionData {
  id: string | number;
  employeeId?: string | number | null;
  employee: string;
  previousDesignationId?: string | number | null;
  previousDesignation: string;
  newDesignationId?: string | number | null;
  newDesignation: string;
  promotionDate: string;
  remarks: string;
}

export interface EmployeePromotionFormData {
  employeeId: string;
  previousDesignationId: string;
  newDesignationId: string;
  promotionDate: string;
  remarks: string;
}

export interface EmployeePromotionPayload {
  employeeId: number;
  previousDesignationId: number;
  newDesignationId: number;
  promotionDate: string;
  remarks?: string;
}

export interface FetchEmployeePromotionParams {
  page?: number;
  limit?: number;
  search?: string;
}

export type EmployeePromotionListResponse = HrListResponse<EmployeePromotionData>;
