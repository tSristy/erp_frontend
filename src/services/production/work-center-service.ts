import { api } from "@/utils/api.service";
import { type WorkCenterRecord, type WorkCenterFormData, emptyWorkCenterFormData } from "@/types/production/work-center";
import type { InventoryListResponse, InventorySelectOption } from "@/types/inventory/inventory";

export { emptyWorkCenterFormData };

const BASE_PATH = "/api/v1/production/work-centers";

export async function fetchWorkCenters(): Promise<InventoryListResponse<WorkCenterRecord>> {
  const result = await api.get(BASE_PATH);
  if (!result.success) {
    throw new Error(result.message || "Failed to fetch Work Centers");
  }
  const data = result.data as WorkCenterRecord[];
  return {
    items: data,
    total: data.length,
    page: 1,
    limit: data.length,
    totalPages: 1,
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
