import { api } from '@/utils/api.service';
import type { CostCenterRecord } from '@/types/finance/cost-center';

const BASE_PATH = '/api/finance/cost-centers';

export async function fetchCostCenters(params: any = {}) {
  const result = await api.get(BASE_PATH, { params });
  if (!result.success) {
    throw new Error(result.message || 'Failed to fetch cost centers');
  }
  return {
    data: result.data?.content || result.data || [],
    total: result.data?.totalElements || result.data?.length || 0,
  };
}

export async function getCostCenterById(id: string | number) {
  const result = await api.get(`${BASE_PATH}/${id}`);
  if (!result.success) {
    throw new Error(result.message || 'Failed to fetch cost center');
  }
  return result.data;
}

export async function createCostCenter(data: CostCenterRecord) {
  const result = await api.post(BASE_PATH, data);
  if (!result.success) {
    throw new Error(result.message || 'Failed to create cost center');
  }
  return result.data;
}

export async function updateCostCenter(id: string | number, data: Partial<CostCenterRecord>) {
  const result = await api.put(`${BASE_PATH}/${id}`, data);
  if (!result.success) {
    throw new Error(result.message || 'Failed to update cost center');
  }
  return result.data;
}

export async function deleteCostCenter(id: string | number) {
  const result = await api.delete(`${BASE_PATH}/${id}`);
  if (!result.success) {
    throw new Error(result.message || 'Failed to delete cost center');
  }
  return result.data;
}
