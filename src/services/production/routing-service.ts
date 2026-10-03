import { api } from "@/utils/api.service";
import { type RoutingRecord, type RoutingFormData, emptyRoutingFormData } from "@/types/production/routing";
import type { InventoryListResponse, InventorySelectOption } from "@/types/inventory/inventory";
import { buildDedicatedSearchRequest, type DedicatedSearchParams } from "@/utils/dedicated-search";

export { emptyRoutingFormData };

const BASE_PATH = "/api/v1/production/routings";

export async function fetchRoutings(
  params: DedicatedSearchParams = {},
): Promise<InventoryListResponse<RoutingRecord>> {
  const request = buildDedicatedSearchRequest(
    BASE_PATH,
    params,
    params.page ?? 1,
  );
  const result = await api.get(request.endpoint, { params: request.params });

  if (!result.success) {
    throw new Error(result.message || "Failed to fetch Routings");
  }

  const payload = result.data as
    | { content?: RoutingRecord[]; data?: RoutingRecord[]; totalElements?: number; totalPages?: number }
    | RoutingRecord[];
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

export async function getRoutingById(id: string): Promise<RoutingFormData> {
  const result = await api.get(`${BASE_PATH}/${id}`);
  if (!result.success) {
    throw new Error(result.message || "Failed to fetch Routing");
  }
  const data = result.data as RoutingFormData;
  return {
    ...emptyRoutingFormData,
    ...data,
    operations: data.operations?.map((op) => ({
      id: op.id,
      sequence: op.sequence?.toString() || "1",
      operationName: op.operationName,
      workCenterId: op.workCenterId?.toString() || "",
      durationMinutes: op.durationMinutes?.toString() || "0",
    })) || [],
  };
}

export async function createRouting(payload: RoutingFormData): Promise<void> {
  const result = await api.post(BASE_PATH, payload);
  if (!result.success) {
    throw new Error(result.message || "Failed to create Routing");
  }
}

export async function updateRouting(id: string, payload: RoutingFormData): Promise<void> {
  const result = await api.put(`${BASE_PATH}/${id}`, payload);
  if (!result.success) {
    throw new Error(result.message || "Failed to update Routing");
  }
}

export async function deleteRouting(id: string): Promise<void> {
  const result = await api.delete(`${BASE_PATH}/${id}`);
  if (!result.success) {
    throw new Error(result.message || "Failed to delete Routing");
  }
}

export async function fetchRoutingOptions(): Promise<InventorySelectOption[]> {
  const result = await api.get(BASE_PATH);
  if (!result.success) {
    throw new Error(result.message || "Failed to fetch Routing Options");
  }
  const data = result.data as RoutingRecord[];
  return data.map((rt) => ({
    value: String(rt.id),
    label: rt.name,
  }));
}
