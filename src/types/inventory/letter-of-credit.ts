export interface LetterOfCreditRecord {
  id: string;
  lcNumber: string;
  lcDate: string;
  lcValue: number;
  currency: string;
  issuingBank: string;
  advisingBank: string;
  status: string;
}

export interface LetterOfCreditFormData {
  lcNumber: string;
  lcDate: string;
  lcValue: string;
  currency: string;
  exchangeRate: string;
  issuingBank: string;
  advisingBank: string;
  portOfLoading: string;
  portOfDischarge: string;
  expiryDate: string;
  status: string;
  remarks: string;
}

export interface LetterOfCreditPayload {
  lcNumber?: string;
  lcDate?: string;
  lcValue?: number;
  currency?: string;
  exchangeRate?: number;
  issuingBank?: string | { id: number };
  advisingBank?: string;
  portOfLoading?: string;
  portOfDischarge?: string;
  expiryDate?: string;
  status?: string;
  remarks?: string;
}
