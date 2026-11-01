import { api } from '@/utils/api.service';
import type { ProfitCenterFormData, ProfitCenterRecord } from '@/types/finance/profit-center';
import { buildDedicatedSearchRequest } from "@/utils/dedicated-search";

const BASE_PATH = '/api/v1/finance/profit-centers';

export async function fetchProfitCenters(params: any = {}) {
  const request = buildDedicatedSearchRequest(BASE_PATH, params, params.page ?? 1);
  const result = await api.get(request.endpoint, { params: request.params });
  if (!result.success) {
    throw new Error(result.message || 'Failed to fetch profit centers');
  }
  return {
    data: result.data?.content || result.data || [],
    total: result.data?.totalElements || result.data?.length || 0,
  };
}

export async function getProfitCenterById(id: string | number) {
  const result = await api.get(`${BASE_PATH}/${id}`);
  if (!result.success) {
    throw new Error(result.message || 'Failed to fetch profit center');
  }
  return result.data;
}

export async function createProfitCenter(data: ProfitCenterFormData) {
  const result = await api.post(BASE_PATH, data);
  if (!result.success) {
    throw new Error(result.message || 'Failed to create profit center');
  }
  return result.data;
}

export async function updateProfitCenter(id: string | number, data: Partial<ProfitCenterRecord>) {
  const result = await api.put(`${BASE_PATH}/${id}`, data);
  if (!result.success) {
    throw new Error(result.message || 'Failed to update profit center');
  }
  return result.data;
}

export async function deleteProfitCenter(id: string | number) {
  const result = await api.delete(`${BASE_PATH}/${id}`);
  if (!result.success) {
    throw new Error(result.message || 'Failed to delete profit center');
  }
  return result.data;
}
