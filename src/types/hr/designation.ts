export interface DesignationData {
  id: string | number;
  code: string;
  name: string;
  grade: string;
}

export interface DesignationFormData {
  code: string;
  name: string;
  grade: string;
}

export interface DesignationPayload {
  code: string;
  name: string;
  grade?: string;
}

export interface FetchDesignationParams {
  page?: number;
  limit?: number;
  search?: string;
}
