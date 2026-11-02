export interface InteractionRecord {
  id: string | number;
  opportunityId: string | number | null;
  opportunityName?: string | null;
  leadId: string | number | null;
  leadName?: string | null;
  interactionDate: string;
  type: string;
  notes: string;
  lead?: { id?: string | number; firstName?: string; lastName?: string; company?: string } | null;
  opportunity?: { id?: string | number; name?: string } | null;
}

export interface InteractionFormData {
  opportunityId: string | number | null;
  leadId: string | number | null;
  interactionDate: string;
  type: string;
  notes: string;
}
