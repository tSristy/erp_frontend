export interface InternalOrderData {
  id: string | number;
  code: string;
  description: string;
  budget: string | number;
  active: boolean;
}

export interface InternalOrderFormData {
  code: string;
  description: string;
  budget: string;
  active: boolean;
}

export interface InternalOrderPayload {
  code: string;
  description: string;
  budget: number;
  active: boolean;
}
