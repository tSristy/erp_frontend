export interface InternalOrderData {
  id: string | number;
  code: string;
  name?: string;
  description: string;
  budget: string | number;
  utilizedAmount?: string | number;
  availableBudget?: string | number;
  budgetControlled?: boolean;
  active: boolean;
}

export interface InternalOrderFormData {
  code: string;
  name?: string;
  description: string;
  budget: string;
  utilizedAmount?: string;
  availableBudget?: string;
  budgetControlled?: boolean;
  active: boolean;
}

export interface InternalOrderPayload {
  code: string;
  name?: string;
  description: string;
  budget: number;
  utilizedAmount?: number;
  availableBudget?: number;
  budgetControlled?: boolean;
  active: boolean;
}
