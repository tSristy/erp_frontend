export interface LeadRecord {
  id: string | number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  company: string;
  source: string;
  status: string;
}

export type LeadFormData = Omit<LeadRecord, "id">;
