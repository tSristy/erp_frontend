import { api } from "@/utils/api.service";
import type { InteractionFormData, InteractionRecord } from "@/types/sales-crm/interaction";

const BASE_PATH = "/api/v1/crm/sales/interactions";

function normalizeList(data: unknown): InteractionRecord[] {
  const payload = data as { content?: InteractionRecord[]; data?: InteractionRecord[] } | InteractionRecord[];
  if (Array.isArray(payload)) return payload;
  return payload?.content || payload?.data || [];
}

export async function fetchInteractions(): Promise<InteractionRecord[]> {
  const result = await api.get(BASE_PATH);
  if (!result.success) throw new Error(result.message || "Failed to fetch interactions");
  return normalizeList(result.data);
}

export async function getInteractionById(id: string | number): Promise<InteractionRecord> {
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
