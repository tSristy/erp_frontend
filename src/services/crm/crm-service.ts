import { api } from "@/utils/api.service";

export interface LoyaltyProfileFormData {
  id?: number | string;
  customerId: string | number | null;
  totalPointsEarned: number | string;
  currentPointsBalance: number | string;
  loyaltyTier: string;
}

export interface LoyaltyLedgerFormData {
  id?: number | string;
  profileId: number | string | null;
  transactionDate: string;
  transactionType: "EARNED" | "REDEEMED";
  points: number | string;
  referenceTransactionNo: string;
}

const LOYALTY_PROFILES_BASE_PATH = "/api/v1/crm/loyalty/profiles";

export const createLoyaltyProfile = async (data: LoyaltyProfileFormData): Promise<LoyaltyProfileFormData> => {
  const result = await api.post(LOYALTY_PROFILES_BASE_PATH, data);
  if (!result.success) throw new Error(result.message || "Failed to create loyalty profile");
  return result.data;
};

export const updateLoyaltyProfile = async (id: string | number, data: LoyaltyProfileFormData): Promise<LoyaltyProfileFormData> => {
  const result = await api.put(`${LOYALTY_PROFILES_BASE_PATH}/${encodeURIComponent(String(id))}`, data);
  if (!result.success) throw new Error(result.message || "Failed to update loyalty profile");
  return result.data;
};

export interface LeadFormData {
  id?: string | number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  company: string;
  source: string;
  status: string;
}

export interface OpportunityFormData {
  id?: string | number;
  name: string;
  leadId: string | number | null;
  customerId: string | number | null;
  amount: number | string;
  expectedCloseDate: string;
  stage: string;
}

export interface InteractionFormData {
  id?: string | number;
  opportunityId: string | number | null;
  leadId: string | number | null;
  interactionDate: string;
  type: string;
  notes: string;
}

const LEADS_BASE_PATH = "/api/v1/crm/sales/leads";

export const createLead = async (data: LeadFormData): Promise<LeadFormData> => {
  const result = await api.post(LEADS_BASE_PATH, data);
  if (!result.success) throw new Error(result.message || "Failed to create lead");
  return result.data;
};

export const updateLead = async (id: string | number, data: LeadFormData): Promise<LeadFormData> => {
  const result = await api.put(`${LEADS_BASE_PATH}/${encodeURIComponent(String(id))}`, data);
  if (!result.success) throw new Error(result.message || "Failed to update lead");
  return result.data;
};

const OPPORTUNITIES_BASE_PATH = "/api/v1/crm/sales/opportunities";
const INTERACTIONS_BASE_PATH = "/api/v1/crm/sales/interactions";

export const createOpportunity = async (data: OpportunityFormData): Promise<OpportunityFormData> => {
  const result = await api.post(OPPORTUNITIES_BASE_PATH, data);
  if (!result.success) throw new Error(result.message || "Failed to create opportunity");
  return result.data;
};

export const updateOpportunity = async (id: string | number, data: OpportunityFormData): Promise<OpportunityFormData> => {
  const result = await api.put(`${OPPORTUNITIES_BASE_PATH}/${encodeURIComponent(String(id))}`, data);
  if (!result.success) throw new Error(result.message || "Failed to update opportunity");
  return result.data;
};

export const createInteraction = async (data: InteractionFormData): Promise<InteractionFormData> => {
  const result = await api.post(INTERACTIONS_BASE_PATH, data);
  if (!result.success) throw new Error(result.message || "Failed to create interaction");
  return result.data;
};

export const updateInteraction = async (id: string | number, data: InteractionFormData): Promise<InteractionFormData> => {
  const result = await api.put(`${INTERACTIONS_BASE_PATH}/${encodeURIComponent(String(id))}`, data);
  if (!result.success) throw new Error(result.message || "Failed to update interaction");
  return result.data;
};
