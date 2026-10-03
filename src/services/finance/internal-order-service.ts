import { api } from '@/utils/api.service';
import type { InternalOrderData, InternalOrderPayload } from '@/types/finance/internal-order';
import { buildDedicatedSearchRequest } from "@/utils/dedicated-search";

const BASE_PATH = '/api/v1/finance/internal-orders';

export async function fetchInternalOrders(params: any = {}) {
  const request = buildDedicatedSearchRequest(BASE_PATH, params, params.page ?? 1);
  const result = await api.get(request.endpoint, { params: request.params });
  if (!result.success) {
    throw new Error(result.message || 'Failed to fetch internal orders');
  }
  return {
    data: result.data?.content || result.data || [],
    total: result.data?.totalElements || result.data?.length || 0,
  };
}

export async function getInternalOrderById(id: string | number) {
  const result = await api.get(`${BASE_PATH}/${id}`);
  if (!result.success) {
    throw new Error(result.message || 'Failed to fetch internal order');
  }
  return result.data;
}

export async function createInternalOrder(data: InternalOrderPayload) {
  const result = await api.post(BASE_PATH, data);
  if (!result.success) {
    throw new Error(result.message || 'Failed to create internal order');
  }
  return result.data;
}

export async function updateInternalOrder(id: string | number, data: Partial<InternalOrderPayload>) {
  const result = await api.put(`${BASE_PATH}/${id}`, data);
  if (!result.success) {
    throw new Error(result.message || 'Failed to update internal order');
  }
  return result.data;
}

export async function deleteInternalOrder(id: string | number) {
  const result = await api.delete(`${BASE_PATH}/${id}`);
  if (!result.success) {
    throw new Error(result.message || 'Failed to delete internal order');
  }
  return result.data;
}
