import { api } from '@/utils/api.service';
import type { CostCenterFormData, CostCenterRecord } from '@/types/finance/cost-center';
import { buildDedicatedSearchRequest } from "@/utils/dedicated-search";

const BASE_PATH = '/api/v1/finance/cost-centers';

export async function fetchCostCenters(params: any = {}) {
  const request = buildDedicatedSearchRequest(BASE_PATH, params, params.page ?? 1);
  const result = await api.get(request.endpoint, { params: request.params });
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

export async function createCostCenter(data: CostCenterFormData) {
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
