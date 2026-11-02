export interface OpportunityRecord {
  id: string | number;
  name: string;
  leadId: string | number | null;
  leadName?: string | null;
  customerId: string | number | null;
  customerName?: string | null;
  amount: number | string;
  expectedCloseDate: string;
  stage: string;
  lead?: { id?: string | number; firstName?: string; lastName?: string; company?: string } | null;
  customer?: { id?: string | number; name?: string } | null;
}

export interface OpportunityFormData {
  name: string;
  leadId: string | number | null;
  customerId: string | number | null;
  amount: number | string;
  expectedCloseDate: string;
  stage: string;
}
