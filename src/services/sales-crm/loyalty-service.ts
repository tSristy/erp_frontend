import { api } from "@/utils/api.service";
import type { LoyaltyProfileFormData, LoyaltyProfileRecord } from "@/types/sales-crm/loyalty";

const BASE_PATH = "/api/v1/crm/loyalty";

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
  try {
    const direct = await api.get(`${BASE_PATH}/${encodeURIComponent(String(id))}`);
    if (direct.success && direct.data) {
      return direct.data as LoyaltyProfileRecord;
    }
  } catch {
    // Fallback to list lookup
  }
  const records = await fetchLoyaltyProfiles();
  const record = records.find((item) => String(item.id) === String(id));
  if (!record) throw new Error("Loyalty profile not found in the current API response");
  return record;
}

export async function getLoyaltyProfileByCustomerId(
  customerId: string | number,
): Promise<LoyaltyProfileRecord | null> {
  if (!customerId || String(customerId).trim() === "" || String(customerId) === "WALK_IN") {
    return null;
  }
  try {
    const records = await fetchLoyaltyProfiles();
    const matched = records.find(
      (item) =>
        String(item.customerId ?? item.customer?.id ?? "") === String(customerId),
    );
    if (matched) {
      return matched;
    }
    return {
      id: 0,
      customerId: Number(customerId),
      totalPointsEarned: 0,
      currentPointsBalance: 0,
      loyaltyTier: "BRONZE",
    };
  } catch {
    return null;
  }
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
