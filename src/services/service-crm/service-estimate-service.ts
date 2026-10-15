import { api } from "@/utils/api.service";
import type { ServiceEstimateFormData, ServiceEstimateRecord } from "@/types/service-crm/service-estimate";
import { buildDedicatedSearchRequest, type DedicatedSearchParams } from "@/utils/dedicated-search";

const LIST_PATH = "/api/v1/crm/service/estimates";
const WRITE_PATH = "/api/v1/crm/service/service-estimates";

function normalizeList(data: unknown): ServiceEstimateRecord[] {
  const payload = data as { content?: ServiceEstimateRecord[]; data?: ServiceEstimateRecord[] } | ServiceEstimateRecord[];
  if (Array.isArray(payload)) return payload;
  return payload?.content || payload?.data || [];
}

export async function searchServiceEstimates(
  params: DedicatedSearchParams = {},
): Promise<{ data: ServiceEstimateRecord[]; total: number }> {
  const request = buildDedicatedSearchRequest(
    LIST_PATH,
    params,
    params.page ?? 1,
  );
  const result = await api.get(request.endpoint, { params: request.params });

  if (!result.success) {
    throw new Error(result.message || "Failed to fetch service estimates");
  }

  const data = normalizeList(result.data);
  const payload = result.data as { totalElements?: number; total?: number };

  return {
    data,
    total: payload?.totalElements ?? payload?.total ?? data.length,
  };
}

export async function fetchServiceEstimates(): Promise<ServiceEstimateRecord[]> {
  const result = await api.get(LIST_PATH);
  if (!result.success) throw new Error(result.message || "Failed to fetch service estimates");
  return normalizeList(result.data);
}

export async function getServiceEstimateById(id: string | number): Promise<ServiceEstimateRecord> {
  const result = await api.get(`${LIST_PATH}/${encodeURIComponent(String(id))}`);
  if (result.success && result.data) {
    return result.data as ServiceEstimateRecord;
  }
  const records = await fetchServiceEstimates();
  const record = records.find((item) => String(item.id) === String(id));
  if (!record) throw new Error("Service estimate not found in the current API response");
  return record;
}

export async function createServiceEstimate(data: ServiceEstimateFormData): Promise<ServiceEstimateRecord> {
  const result = await api.post(WRITE_PATH, data);
  if (!result.success) throw new Error(result.message || "Failed to create service estimate");
  return result.data;
}

export async function updateServiceEstimate(id: string | number, data: ServiceEstimateFormData): Promise<ServiceEstimateRecord> {
  const result = await api.put(`${WRITE_PATH}/${encodeURIComponent(String(id))}`, data);
  if (!result.success) throw new Error(result.message || "Failed to update service estimate");
  return result.data;
}

// Conventional DELETE /{id} route inferred from existing PUT /{id}.
// Verify method support with the backend before marking Delete as PASS.
export async function deleteServiceEstimate(id: string | number): Promise<void> {
  const result = await api.delete(
    `${WRITE_PATH}/${encodeURIComponent(String(id))}`,
  );

  if (!result.success) {
    throw new Error(
      `HTTP ${result.status ?? "unknown"}: ${result.message || "Failed to delete service estimate"}`,
    );
  }
}
