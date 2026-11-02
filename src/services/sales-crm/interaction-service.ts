import { api } from "@/utils/api.service";
import type { InteractionFormData, InteractionRecord } from "@/types/sales-crm/interaction";
import { buildDedicatedSearchRequest, type DedicatedSearchParams } from "@/utils/dedicated-search";

const BASE_PATH = "/api/v1/crm/sales/interactions";

function normalizeList(data: unknown): InteractionRecord[] {
  const payload = data as { content?: InteractionRecord[]; data?: InteractionRecord[] } | InteractionRecord[];
  if (Array.isArray(payload)) return payload;
  return payload?.content || payload?.data || [];
}

export async function searchInteractions(
  params: DedicatedSearchParams = {},
): Promise<{ data: InteractionRecord[]; total: number }> {
  const request = buildDedicatedSearchRequest(
    BASE_PATH,
    params,
    params.page ?? 1,
  );
  const result = await api.get(request.endpoint, { params: request.params });

  if (!result.success) {
    throw new Error(result.message || "Failed to fetch interactions");
  }

  const data = normalizeList(result.data);
  const payload = result.data as { totalElements?: number; total?: number };

  return {
    data,
    total: payload?.totalElements ?? payload?.total ?? data.length,
  };
}

export async function fetchInteractions(): Promise<InteractionRecord[]> {
  const result = await api.get(BASE_PATH);
  if (!result.success) throw new Error(result.message || "Failed to fetch interactions");
  return normalizeList(result.data);
}

export async function getInteractionById(id: string | number): Promise<InteractionRecord> {
  try {
    const direct = await api.get(`${BASE_PATH}/${encodeURIComponent(String(id))}`);
    if (direct.success && direct.data) {
      return direct.data as InteractionRecord;
    }
  } catch {
    // Fallback to list lookup
  }
  const records = await fetchInteractions();
  const record = records.find((item) => String(item.id) === String(id));
  if (!record) throw new Error("Interaction not found in the current API response");
  return record;
}

export async function createInteraction(data: InteractionFormData): Promise<InteractionRecord> {
  const result = await api.post(BASE_PATH, data);
  if (!result.success) throw new Error(result.message || "Failed to create interaction");
  return result.data;
}

export async function updateInteraction(id: string | number, data: InteractionFormData): Promise<InteractionRecord> {
  const result = await api.put(`${BASE_PATH}/${encodeURIComponent(String(id))}`, data);
  if (!result.success) throw new Error(result.message || "Failed to update interaction");
  return result.data;
}
