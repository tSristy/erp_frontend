import { api } from "@/utils/api.service";
import { type WorkCenterRecord, type WorkCenterFormData, emptyWorkCenterFormData } from "@/types/production/work-center";
import type { InventoryListResponse, InventorySelectOption } from "@/types/inventory/inventory";

export { emptyWorkCenterFormData };

const BASE_PATH = "/api/v1/production/work-centers";

export async function fetchWorkCenters(params: { page?: number; limit?: number; search?: string } = {}): Promise<InventoryListResponse<any>> {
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
