export interface LeadRecord {
  id: string | number;
  firstName: string;
  lastName: string;
  fullName?: string;
  email: string;
  phone: string;
  company: string;
  source: string;
  status: string;
  convertedCustomerId?: number | null;
  convertedOpportunityId?: number | null;
}

export type LeadFormData = Omit<LeadRecord, "id" | "fullName">;
