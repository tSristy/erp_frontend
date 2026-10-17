import { api } from "@/utils/api.service";
import type {
  ServicePartsRequisitionFormData,
  ServicePartsRequisitionRecord,
} from "@/types/service-crm/service-parts-requisition";
import { buildDedicatedSearchRequest, type DedicatedSearchParams } from "@/utils/dedicated-search";

const BASE_PATH = "/api/v1/crm/service/parts-requisitions";

function normalizeList(data: unknown): ServicePartsRequisitionRecord[] {
  const payload = data as
    | {
        content?: ServicePartsRequisitionRecord[];
        data?: ServicePartsRequisitionRecord[];
      }
    | ServicePartsRequisitionRecord[];
  if (Array.isArray(payload)) return payload;
  return payload?.content || payload?.data || [];
}

export async function searchServicePartsRequisitions(
  params: DedicatedSearchParams = {},
): Promise<{ data: ServicePartsRequisitionRecord[]; total: number }> {
  const request = buildDedicatedSearchRequest(
    BASE_PATH,
    params,
    params.page ?? 1,
  );
  const result = await api.get(request.endpoint, { params: request.params });

  if (!result.success) {
    throw new Error(result.message || "Failed to fetch parts requisitions");
  }

  const data = normalizeList(result.data);
  const payload = result.data as { totalElements?: number; total?: number };

  return {
    data,
    total: payload?.totalElements ?? payload?.total ?? data.length,
  };
}

export async function fetchServicePartsRequisitions(): Promise<ServicePartsRequisitionRecord[]> {
  const result = await api.get(BASE_PATH);
  if (!result.success) throw new Error(result.message || "Failed to fetch parts requisitions");
  return normalizeList(result.data);
}

export async function getServicePartsRequisitionById(id: string | number): Promise<ServicePartsRequisitionRecord> {
  const direct = await api.get(`${BASE_PATH}/${encodeURIComponent(String(id))}`);
  if (direct.success && direct.data) {
    return direct.data as ServicePartsRequisitionRecord;
  }
  const records = await fetchServicePartsRequisitions();
  const record = records.find((item) => String(item.id) === String(id));
  if (!record) throw new Error("Parts requisition not found in the current API response");
  return record;
}

export async function createServicePartsRequisition(
  data: ServicePartsRequisitionFormData,
): Promise<ServicePartsRequisitionRecord> {
  const result = await api.post(BASE_PATH, data);
  if (!result.success) throw new Error(result.message || "Failed to create parts requisition");
  return result.data;
}

export async function updateServicePartsRequisition(
  id: string | number,
  data: ServicePartsRequisitionFormData,
): Promise<ServicePartsRequisitionRecord> {
  const result = await api.put(`${BASE_PATH}/${encodeURIComponent(String(id))}`, data);
  if (!result.success) throw new Error(result.message || "Failed to update parts requisition");
  return result.data;
}

// Conventional DELETE /{id} route inferred from existing PUT /{id}.
// Verify method support with the backend before marking Delete as PASS.
export async function deleteServicePartsRequisition(id: string | number): Promise<void> {
  const result = await api.delete(
    `${BASE_PATH}/${encodeURIComponent(String(id))}`,
  );

  if (!result.success) {
    throw new Error(
      `HTTP ${result.status ?? "unknown"}: ${result.message || "Failed to delete service parts requisition"}`,
    );
  }
}
