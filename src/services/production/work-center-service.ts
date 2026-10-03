import { api } from "@/utils/api.service";
import { type WorkCenterRecord, type WorkCenterFormData, emptyWorkCenterFormData } from "@/types/production/work-center";
import type { InventoryListResponse, InventorySelectOption } from "@/types/inventory/inventory";
import { buildDedicatedSearchRequest, type DedicatedSearchParams } from "@/utils/dedicated-search";

export { emptyWorkCenterFormData };

const BASE_PATH = "/api/v1/production/work-centers";

export async function fetchWorkCenters(
  params: DedicatedSearchParams = {},
): Promise<InventoryListResponse<WorkCenterRecord>> {
  const request = buildDedicatedSearchRequest(
    BASE_PATH,
    params,
    params.page ?? 1,
  );
  const result = await api.get(request.endpoint, { params: request.params });

  if (!result.success) {
    throw new Error(result.message || "Failed to fetch Work Centers");
  }

  const payload = result.data as
    | { content?: WorkCenterRecord[]; data?: WorkCenterRecord[]; totalElements?: number; totalPages?: number }
    | WorkCenterRecord[];
  const data = Array.isArray(payload)
    ? payload
    : payload?.content || payload?.data || [];
  const total = Array.isArray(payload)
    ? payload.length
    : payload?.totalElements ?? data.length;
  const pageSize = Math.max(1, Number(params.limit ?? params.size ?? 10));

  return {
    items: data,
    total,
    page: params.page ?? 1,
    limit: pageSize,
    totalPages: Array.isArray(payload)
      ? Math.max(1, Math.ceil(total / pageSize))
      : payload?.totalPages ?? Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function getWorkCenterById(id: string): Promise<WorkCenterFormData> {
  const result = await api.get(`${BASE_PATH}/${id}`);
  if (!result.success) {
    throw new Error(result.message || "Failed to fetch Work Center");
  }
  const data = result.data as WorkCenterFormData;
  return {
    ...emptyWorkCenterFormData,
    ...data,
    costPerHour: data.costPerHour?.toString() || "0",
    capacityPerHour: data.capacityPerHour?.toString() || "1",
  };
}

export async function createWorkCenter(payload: WorkCenterFormData): Promise<void> {
  const result = await api.post(BASE_PATH, payload);
  if (!result.success) {
    throw new Error(result.message || "Failed to create Work Center");
  }
}

export async function updateWorkCenter(id: string, payload: WorkCenterFormData): Promise<void> {
  const result = await api.put(`${BASE_PATH}/${id}`, payload);
  if (!result.success) {
    throw new Error(result.message || "Failed to update Work Center");
  }
}

export async function deleteWorkCenter(id: string): Promise<void> {
  const result = await api.delete(`${BASE_PATH}/${id}`);
  if (!result.success) {
    throw new Error(result.message || "Failed to delete Work Center");
  }
}

export async function fetchWorkCenterOptions(): Promise<InventorySelectOption[]> {
  const result = await api.get(BASE_PATH);
  if (!result.success) {
    throw new Error(result.message || "Failed to fetch Work Center Options");
  }
  const data = result.data as WorkCenterRecord[];
  return data.map((wc) => ({
    value: String(wc.id),
    label: wc.name,
    meta: wc.code,
  }));
}
