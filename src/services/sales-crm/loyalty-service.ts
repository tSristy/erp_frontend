import { api } from "@/utils/api.service";
import type { LoyaltyProfileFormData, LoyaltyProfileRecord } from "@/types/sales-crm/loyalty";

const BASE_PATH = "/api/crm/loyalty/profiles";

function normalizeList(data: unknown): LoyaltyProfileRecord[] {
  const payload = data as { content?: LoyaltyProfileRecord[]; data?: LoyaltyProfileRecord[] } | LoyaltyProfileRecord[];
  if (Array.isArray(payload)) return payload;
  return payload?.content || payload?.data || [];
}

export async function fetchLoyaltyProfiles(): Promise<LoyaltyProfileRecord[]> {
  const result = await api.get(BASE_PATH);
  if (!result.success) throw new Error(result.message || "Failed to fetch loyalty profiles");
  return normalizeList(result.data);
}

export async function getLoyaltyProfileById(id: string | number): Promise<LoyaltyProfileRecord> {
  const records = await fetchLoyaltyProfiles();
  const record = records.find((item) => String(item.id) === String(id));
  if (!record) throw new Error("Loyalty profile not found in the current API response");
  return record;
}

export async function createLoyaltyProfile(data: LoyaltyProfileFormData): Promise<LoyaltyProfileRecord> {
  const result = await api.post(BASE_PATH, data);
  if (!result.success) throw new Error(result.message || "Failed to create loyalty profile");
  return result.data;
}

export async function updateLoyaltyProfile(id: string | number, data: LoyaltyProfileFormData): Promise<LoyaltyProfileRecord> {
  const result = await api.put(`${BASE_PATH}/${encodeURIComponent(String(id))}`, data);
  if (!result.success) throw new Error(result.message || "Failed to update loyalty profile");
  return result.data;
}
