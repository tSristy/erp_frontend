export interface OpportunityRecord {
  id: string | number;
  name: string;
  leadId: string | number | null;
  customerId: string | number | null;
  amount: number | string;
  expectedCloseDate: string;
  stage: string;
  lead?: { id?: string | number } | null;
  customer?: { id?: string | number } | null;
}

export interface OpportunityFormData {
  name: string;
  leadId: string | number | null;
  customerId: string | number | null;
  amount: number | string;
  expectedCloseDate: string;
  stage: string;
}
