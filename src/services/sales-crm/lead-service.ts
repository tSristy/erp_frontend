import { api } from "@/utils/api.service";
import type { LeadFormData, LeadRecord } from "@/types/sales-crm/lead";

const BASE_PATH = "/api/v1/crm/sales/leads";

function normalizeList(data: unknown): LeadRecord[] {
  const payload = data as { content?: LeadRecord[]; data?: LeadRecord[] } | LeadRecord[];
  if (Array.isArray(payload)) return payload;
  return payload?.content || payload?.data || [];
}

export async function fetchLeads(): Promise<LeadRecord[]> {
  const result = await api.get(BASE_PATH);
  if (!result.success) throw new Error(result.message || "Failed to fetch leads");
  return normalizeList(result.data);
}

export async function getLeadById(id: string | number): Promise<LeadRecord> {
  const records = await fetchLeads();
  const record = records.find((item) => String(item.id) === String(id));
  if (!record) throw new Error("Lead not found in the current API response");
  return record;
}

export async function createLead(data: LeadFormData): Promise<LeadRecord> {
  const result = await api.post(BASE_PATH, data);
  if (!result.success) throw new Error(result.message || "Failed to create lead");
  return result.data;
}

export async function updateLead(id: string | number, data: LeadFormData): Promise<LeadRecord> {
  const result = await api.put(`${BASE_PATH}/${encodeURIComponent(String(id))}`, data);
  if (!result.success) throw new Error(result.message || "Failed to update lead");
  return result.data;
}
