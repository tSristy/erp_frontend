export interface LoanData {
  id: string | number;
  code: string;
  name: string;
  principalAmount: string | number;
  interestRate: string | number;
  principalAccount?: any;
  interestAccount?: any;
  active: boolean;
}

export interface LoanFormData {
  code: string;
  name: string;
  principalAmount: string;
  interestRate: string;
  principalAccount: string;
  interestAccount: string;
  active: boolean;
}

export interface LoanPayload {
  code: string;
  name: string;
  principalAmount: number;
  interestRate: number;
  principalAccount?: { id: number } | null;
  interestAccount?: { id: number } | null;
  active: boolean;
}
