export interface ProjectData {
  id: string | number;
  code: string;
  name: string;
  startDate: string;
  endDate: string;
  budget: string | number;
  active: boolean;
}

export interface ProjectFormData {
  code: string;
  name: string;
  startDate: string;
  endDate: string;
  budget: string;
  active: boolean;
}

export interface ProjectPayload {
  code: string;
  name: string;
  startDate: string;
  endDate: string;
  budget: number;
  active: boolean;
}
