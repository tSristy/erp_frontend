import { api } from "@/utils/api.service";
import { type RoutingRecord, type RoutingFormData, emptyRoutingFormData } from "@/types/production/routing";
import type { InventoryListResponse, InventorySelectOption } from "@/types/inventory/inventory";

export { emptyRoutingFormData };

const BASE_PATH = "/api/v1/production/routings";

export async function fetchRoutings(params: { page?: number; limit?: number; search?: string } = {}): Promise<InventoryListResponse<any>> {
  const page = Math.max(0, (params.page ?? 1) - 1);
  const limit = params.limit ?? 500;
  const search = params.search?.trim() ?? "";
  const endpoint = search ? `${BASE_PATH}/search` : BASE_PATH;

  const result = await api.get(endpoint, {
    params: {
      page,
      size: limit,
      limit,
      ...(search ? { q: search } : {}),
    },
  });
  
  if (!result.success) {
    throw new Error(result.message || "Failed to fetch");
  }
  
  const records = Array.isArray(result.data) ? result.data : result.data?.content || [];
  const total = Array.isArray(result.data) ? result.data.length : result.data?.totalElements || 0;
  
  return {
    items: records,
    data: records,
    total,
    page: (params.page ?? 1),
    limit,
    totalPages: Math.ceil(total / limit)
  } as any;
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
