export interface DepartmentData {
  id: string | number;
  code: string;
  name: string;
  description: string;
}

export interface DepartmentFormData {
  code: string;
  name: string;
  description: string;
}

export interface DepartmentPayload {
  code: string;
  name: string;
  description?: string;
}

export interface FetchDepartmentParams {
  page?: number;
  limit?: number;
  search?: string;
}
