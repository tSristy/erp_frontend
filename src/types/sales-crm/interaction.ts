export interface InteractionRecord {
  id: string | number;
  opportunityId: string | number | null;
  leadId: string | number | null;
  interactionDate: string;
  type: string;
  notes: string;
  lead?: { id?: string | number } | null;
  opportunity?: { id?: string | number } | null;
}

export interface InteractionFormData {
  opportunityId: string | number | null;
  leadId: string | number | null;
  interactionDate: string;
  type: string;
  notes: string;
}
