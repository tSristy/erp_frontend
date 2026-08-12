export interface HrListResponse<T> {
  data: T[];
  total: number;
}

export interface HrSelectOption {
  value: string;
  label: string;
  meta?: string;
}

export type HrFormMode = "create" | "edit" | "view";

