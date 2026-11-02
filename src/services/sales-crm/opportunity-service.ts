import { api } from "@/utils/api.service";
import type { OpportunityFormData, OpportunityRecord } from "@/types/sales-crm/opportunity";
import { buildDedicatedSearchRequest, type DedicatedSearchParams } from "@/utils/dedicated-search";

const BASE_PATH = "/api/v1/crm/sales/opportunities";

function normalizeList(data: unknown): OpportunityRecord[] {
  const payload = data as { content?: OpportunityRecord[]; data?: OpportunityRecord[] } | OpportunityRecord[];
  if (Array.isArray(payload)) return payload;
  return payload?.content || payload?.data || [];
}

export async function searchOpportunities(
  params: DedicatedSearchParams = {},
): Promise<{ data: OpportunityRecord[]; total: number }> {
  const request = buildDedicatedSearchRequest(
    BASE_PATH,
    params,
    params.page ?? 1,
  );
  const result = await api.get(request.endpoint, { params: request.params });

  if (!result.success) {
    throw new Error(result.message || "Failed to fetch opportunities");
  }

  const data = normalizeList(result.data);
  const payload = result.data as { totalElements?: number; total?: number };

  return {
    data,
    total: payload?.totalElements ?? payload?.total ?? data.length,
  };
}

export async function fetchOpportunities(): Promise<OpportunityRecord[]> {
  const result = await api.get(BASE_PATH);
  if (!result.success) throw new Error(result.message || "Failed to fetch opportunities");
  return normalizeList(result.data);
}

export async function getOpportunityById(id: string | number): Promise<OpportunityRecord> {
  try {
    const direct = await api.get(`${BASE_PATH}/${encodeURIComponent(String(id))}`);
    if (direct.success && direct.data) {
      return direct.data as OpportunityRecord;
    }
  } catch {
    // Fallback to list lookup
  }
  const records = await fetchOpportunities();
  const record = records.find((item) => String(item.id) === String(id));
  if (!record) throw new Error("Opportunity not found in the current API response");
  return record;
}

export async function createOpportunity(data: OpportunityFormData): Promise<OpportunityRecord> {
  const result = await api.post(BASE_PATH, data);
  if (!result.success) throw new Error(result.message || "Failed to create opportunity");
  return result.data;
}

export async function updateOpportunity(id: string | number, data: OpportunityFormData): Promise<OpportunityRecord> {
  const result = await api.put(`${BASE_PATH}/${encodeURIComponent(String(id))}`, data);
  if (!result.success) throw new Error(result.message || "Failed to update opportunity");
  return result.data;
}

export async function fetchOpportunityOptions(): Promise<
  {
    value: string;
    label: string;
    customerId?: string;
    leadId?: string;
    stage?: string;
    amount?: number;
  }[]
> {
  try {
    const opportunities = await fetchOpportunities();
    return opportunities.map((o) => {
      const custId = o.customerId ?? o.customer?.id;
      const lId = o.leadId ?? o.lead?.id;
      const custName = o.customerName ?? o.customer?.name;
      return {
        value: String(o.id),
        label: `${o.name || `Opportunity #${o.id}`}${custName ? ` (${custName})` : ""} [${o.stage || "OPEN"}]`,
        customerId: custId != null ? String(custId) : undefined,
        leadId: lId != null ? String(lId) : undefined,
        stage: o.stage,
        amount: o.amount != null ? Number(o.amount) : undefined,
      };
    });
  } catch {
    return [];
  }
}
