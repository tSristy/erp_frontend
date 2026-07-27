export interface LetterOfCreditRecord {
  id: string;
  lcNumber: string;
  lcDate: string;
  lcValue: number;
  currency: string;
  bankName: string;
  supplier: string;
  status: string;
}

export interface LetterOfCreditFormData {
  lcNumber: string;
  lcDate: string;
  lcValue: string;
  currency: string;
  bankName: string;
  supplier: string;
  expiryDate: string;
  status: string;
  remarks: string;
}

export interface LetterOfCreditPayload {
  lcNumber?: string;
  lcDate?: string;
  lcValue?: number;
  currency?: string;
  bankName?: string;
  supplier?: string | { id: number };
  expiryDate?: string;
  status?: string;
  remarks?: string;
}
