import { api } from "@/utils/api.service";
import { type RoutingRecord, type RoutingFormData, emptyRoutingFormData } from "@/types/production/routing";
import type { InventoryListResponse, InventorySelectOption } from "@/types/inventory/inventory";

export { emptyRoutingFormData };

const BASE_PATH = "/api/v1/production/routings";

export async function fetchRoutings(): Promise<InventoryListResponse<RoutingRecord>> {
  const result = await api.get(BASE_PATH);
  if (!result.success) {
    throw new Error(result.message || "Failed to fetch Routings");
  }
  const data = result.data as RoutingRecord[];
  return {
    items: data,
    total: data.length,
    page: 1,
    limit: data.length,
    totalPages: 1,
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
