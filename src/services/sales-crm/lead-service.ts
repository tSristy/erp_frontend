import { api } from "@/utils/api.service";
import type { LeadFormData, LeadRecord } from "@/types/sales-crm/lead";
import { buildDedicatedSearchRequest, type DedicatedSearchParams } from "@/utils/dedicated-search";

const BASE_PATH = "/api/v1/crm/sales/leads";

function normalizeList(data: unknown): LeadRecord[] {
  const payload = data as { content?: LeadRecord[]; data?: LeadRecord[] } | LeadRecord[];
  if (Array.isArray(payload)) return payload;
  return payload?.content || payload?.data || [];
}

export async function searchLeads(
  params: DedicatedSearchParams = {},
): Promise<{ data: LeadRecord[]; total: number }> {
  const request = buildDedicatedSearchRequest(
    BASE_PATH,
    params,
    params.page ?? 1,
  );
  const result = await api.get(request.endpoint, { params: request.params });

  if (!result.success) {
    throw new Error(result.message || "Failed to fetch leads");
  }

  const data = normalizeList(result.data);
  const payload = result.data as { totalElements?: number; total?: number };

  return {
    data,
    total: payload?.totalElements ?? payload?.total ?? data.length,
  };
}

export async function fetchLeads(): Promise<LeadRecord[]> {
  const result = await api.get(BASE_PATH);
  if (!result.success) throw new Error(result.message || "Failed to fetch leads");
  return normalizeList(result.data);
}

export async function getLeadById(id: string | number): Promise<LeadRecord> {
  try {
    const direct = await api.get(`${BASE_PATH}/${encodeURIComponent(String(id))}`);
    if (direct.success && direct.data) {
      return direct.data as LeadRecord;
    }
  } catch {
    // Fallback to list lookup
  }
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

export async function convertLead(
  id: string | number,
  params?: { opportunityName?: string; amount?: number | string; expectedCloseDate?: string },
): Promise<LeadRecord> {
  const result = await api.post(
    `${BASE_PATH}/${encodeURIComponent(String(id))}/convert`,
    params || {},
  );
  if (!result.success) throw new Error(result.message || "Failed to convert lead");
  return result.data as LeadRecord;
}

export async function fetchLeadOptions(): Promise<
  { value: string; label: string; convertedCustomerId?: number | null }[]
> {
  try {
    const leads = await fetchLeads();
    return leads.map((l) => {
      const name = [l.firstName, l.lastName].filter(Boolean).join(" ") || `Lead #${l.id}`;
      const comp = l.company ? ` (${l.company})` : "";
      return {
        value: String(l.id),
        label: `${name}${comp} — #${l.id}`,
        convertedCustomerId: l.convertedCustomerId ?? null,
      };
    });
  } catch {
    return [];
  }
}
