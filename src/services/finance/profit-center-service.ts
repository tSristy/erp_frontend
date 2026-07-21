import { api } from '@/utils/api.service';
import type { ProfitCenterRecord } from '@/types/finance/profit-center';

const BASE_PATH = '/api/finance/profit-centers';

export async function fetchProfitCenters(params: any = {}) {
  const result = await api.get(BASE_PATH, { params });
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

export async function createProfitCenter(data: ProfitCenterRecord) {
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
